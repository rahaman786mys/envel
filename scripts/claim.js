// ENVEL claimer for one wallet: claim(), then user-decrypt own refund + allocation.
// Usage: AUCTION=0x... KEY_FILE=... CONTRACT=0x... node claim.js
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
const CONTRACT = process.env.CONTRACT || AUCTION;
const pk = fs.readFileSync(process.env.KEY_FILE, "utf8").trim();
const account = privateKeyToAccount(pk.startsWith("0x") ? pk : "0x" + pk);

const publicClient = createPublicClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))) });
const walletClient = createWalletClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))), account });
const chain = { ...bscTestnet, network: RPC };
const config = createConfig({ chains: [chain], publicClient, walletClient, relayers: { [chain.id]: node() } });
const sdk = new ZamaSDK(config);

const abi = [
  { type: "function", name: "claim", inputs: [], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "claimed", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "refundOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "allocationOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
];

const already = await publicClient.readContract({ address: AUCTION, abi, functionName: "claimed", args: [account.address] });
if (!already) {
  const hash = await walletClient.writeContract({ address: AUCTION, abi, functionName: "claim" });
  await publicClient.waitForTransactionReceipt({ hash });
  console.log("claim tx", hash);
} else {
  console.log("already claimed");
}
const refund = await publicClient.readContract({ address: AUCTION, abi, functionName: "refundOf", args: [account.address] });
const alloc = await publicClient.readContract({ address: AUCTION, abi, functionName: "allocationOf", args: [account.address] });
const values = await sdk.decryption.decryptValues([
  { encryptedValue: refund, contractAddress: CONTRACT },
  { encryptedValue: alloc, contractAddress: CONTRACT },
]);
console.log("wallet", account.address);
console.log("refund", values[refund]?.toString());
console.log("allocation", values[alloc]?.toString());
sdk.terminate?.();
process.exit(0);
