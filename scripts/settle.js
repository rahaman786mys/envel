// ENVEL keeper: close â†’ requestReveal â†’ public decrypt (b3 only) â†’ settle with KMS proof.
// Usage: AUCTION=0x... [KEEPER_KEY_FILE=...] node settle.js
import { createPublicClient, createWalletClient, fallback, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ZamaSDK } from "@zama-fhe/sdk";
import { node } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/viem";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import fs from "node:fs";

const RPCS = (process.env.RPC || "https://bsc-testnet-rpc.publicnode.com,https://data-seed-prebsc-1-s1.bnbchain.org:8545,https://data-seed-prebsc-2-s1.bnbchain.org:8545,https://bsc-testnet.drpc.org")
  .split(",").map((s) => s.trim()).filter(Boolean);
const RPC = RPCS[0];
const CHAIN = {
  id: 97,
  name: "BNB Smart Chain Testnet",
  nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
  blockExplorers: { default: { name: "BscScan", url: "https://testnet.bscscan.com" } },
  testnet: true,
};
const AUCTION = process.env.AUCTION;
if (!AUCTION) throw new Error("set AUCTION");
const keyFile = process.env.KEEPER_KEY_FILE;
if (!keyFile) throw new Error("set KEEPER_KEY_FILE to a local key file path (never commit it)");
const pk = fs.readFileSync(keyFile, "utf8").trim();
const account = privateKeyToAccount(pk.startsWith("0x") ? pk : "0x" + pk);

const publicClient = createPublicClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))) });
const walletClient = createWalletClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))), account });
const chain = { ...bscTestnet, network: RPC };
const config = createConfig({ chains: [chain], publicClient, walletClient, relayers: { [chain.id]: node() } });
const sdk = new ZamaSDK(config);

const auctionAbi = [
  { type: "function", name: "phase", inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view" },
  { type: "function", name: "b3Handle", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "requestReveal", inputs: [], outputs: [], stateMutability: "nonpayable" },
  {
    type: "function",
    name: "settle",
    inputs: [{ name: "abiEncodedClearValues", type: "bytes" }, { name: "decryptionProof", type: "bytes" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
];

async function sendAndWait(label, send) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const hash = await send();
      console.log(`${label} tx`, hash);
      const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 120_000 });
      if (receipt.status !== "success") throw new Error(`${label} reverted`);
      return receipt;
    } catch (e) {
      console.log(`${label} attempt ${attempt} failed: ${e.shortMessage || e.message}`);
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 4000 * attempt));
    }
  }
}

const phase = Number(await publicClient.readContract({ address: AUCTION, abi: auctionAbi, functionName: "phase" }));
console.log("phase", phase, "(0 open, 1 closed, 2 revealed, 3 settled, 4 failed, 5 cancelled)");

if (phase === 0) {
  console.log("auction still open; nothing to do");
  process.exit(0);
}
if (phase === 1) {
  await sendAndWait("requestReveal", () => walletClient.writeContract({ address: AUCTION, abi: auctionAbi, functionName: "requestReveal" }));
}
if (phase <= 2) {
  const handle = await publicClient.readContract({ address: AUCTION, abi: auctionAbi, functionName: "b3Handle" });
  console.log("b3 handle", handle);
  const { clearValues, abiEncodedClearValues, decryptionProof } = await sdk.decryption.decryptPublicValues([handle]);
  console.log("clearValues", JSON.stringify(clearValues, (k, v) => (typeof v === "bigint" ? v.toString() : v)));
  await sendAndWait("settle", () => walletClient.writeContract({
    address: AUCTION,
    abi: auctionAbi,
    functionName: "settle",
    args: [abiEncodedClearValues, decryptionProof],
  }));
} else {
  console.log("already settled/failed/cancelled");
}
sdk.terminate?.();
process.exit(0);

