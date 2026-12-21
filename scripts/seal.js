// ENVEL robust bidder: commit encrypted quantity, then seal encrypted bid, with receipt retries.
// Usage: AUCTION=0x... KEY_FILE=... BID_AMOUNT=... BID_QTY=... node seal.js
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
  testnet: true,
};
const AUCTION = process.env.AUCTION;
const CUSDC = "0xbD875FBC6048461f703691793049Da082CeF9e78";
const pk = fs.readFileSync(process.env.KEY_FILE, "utf8").trim();
const account = privateKeyToAccount(pk.startsWith("0x") ? pk : "0x" + pk);
const amount = BigInt(process.env.BID_AMOUNT || "6000000");
const qty = BigInt(process.env.BID_QTY || "50");

const publicClient = createPublicClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u, { timeout: 120_000, retryCount: 4 }))) });
const walletClient = createWalletClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u, { timeout: 120_000, retryCount: 4 }))), account });
const chain = { ...bscTestnet, network: RPC };
const config = createConfig({ chains: [chain], publicClient, walletClient, relayers: { [chain.id]: node() } });
const sdk = new ZamaSDK(config);
const token = sdk.createToken(CUSDC);

const auctionAbi = [
  { type: "function", name: "hasBid", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "quantityCommitted", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "commitQuantity", inputs: [{ type: "bytes32" }, { type: "bytes" }], outputs: [], stateMutability: "nonpayable" },
];

async function waitTx(hash, label) {
  for (let i = 0; i < 12; i++) {
    try {
      const r = await publicClient.waitForTransactionReceipt({ hash, timeout: 20_000 });
      console.log(`${label}: ${hash} status=${r.status}`);
      return r;
    } catch (e) {
      if (String(e.message).includes("reverted")) throw e;
      console.log(`${label}: receipt not ready (${i + 1}/12), retrying…`);
    }
  }
  console.log(`${label}: ${hash} sent but receipt not observed; verify on BscScan`);
  return null;
}

console.log("account", account.address, "amount", amount.toString(), "qty", qty.toString());

// 1) encrypted quantity (bound to auction + bidder)
if (!(await publicClient.readContract({ address: AUCTION, abi: auctionAbi, functionName: "quantityCommitted", args: [account.address] }))) {
  const encQ = await sdk.encrypt({
    values: [{ type: "euint64", value: qty }],
    contractAddress: AUCTION,
    userAddress: account.address,
  });
  const hQ = await walletClient.writeContract({
    address: AUCTION,
    abi: auctionAbi,
    functionName: "commitQuantity",
    args: [encQ.encryptedValues[0], encQ.inputProof],
  });
  await waitTx(hQ, "commitQuantity");
} else {
  console.log("quantity already committed");
}

// 2) sealed bid (amount bound to cUSDC + bidder)
if (await publicClient.readContract({ address: AUCTION, abi: auctionAbi, functionName: "hasBid", args: [account.address] })) {
  console.log("already bid");
  process.exit(0);
}
const res = await token.confidentialTransferAndCall(AUCTION, amount, "0x");
console.log("bid tx", res.txHash ?? JSON.stringify(res, (k, v) => (typeof v === "bigint" ? v.toString() : v)).slice(0, 200));
await waitTx(res.txHash, "bid");
const ok = await publicClient.readContract({ address: AUCTION, abi: auctionAbi, functionName: "hasBid", args: [account.address] });
console.log("hasBid after:", ok);
sdk.terminate?.();
process.exit(0);
