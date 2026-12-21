// ENVEL vesting claim + private decrypt of the claimable amount.
// Usage: AUCTION=0x... KEY_FILE=... node vest.js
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
const pk = fs.readFileSync(process.env.KEY_FILE, "utf8").trim();
const account = privateKeyToAccount(pk.startsWith("0x") ? pk : "0x" + pk);
const publicClient = createPublicClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))) });
const walletClient = createWalletClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))), account });
const chain = { ...bscTestnet, network: RPC };
const config = createConfig({ chains: [chain], publicClient, walletClient, relayers: { [chain.id]: node() } });
const sdk = new ZamaSDK(config);

const abi = [
  { type: "function", name: "claimVested", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "nonpayable" },
  { type: "function", name: "claimableOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "claimedOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "fullyClaimed", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
];

const hash = await walletClient.writeContract({ address: AUCTION, abi, functionName: "claimVested" });
const receipt = await publicClient.waitForTransactionReceipt({ hash });
console.log("claimVested tx", hash, "status", receipt.status);

const claimable = await publicClient.readContract({ address: AUCTION, abi, functionName: "claimableOf", args: [account.address] });
const claimed = await publicClient.readContract({ address: AUCTION, abi, functionName: "claimedOf", args: [account.address] });
const fully = await publicClient.readContract({ address: AUCTION, abi, functionName: "fullyClaimed", args: [account.address] });
const values = await sdk.decryption.decryptValues([
  { encryptedValue: claimable, contractAddress: AUCTION },
  { encryptedValue: claimed, contractAddress: AUCTION },
]);
console.log("wallet", account.address, "fullyClaimed", fully);
console.log("claimable (private):", values[claimable]?.toString(), "claimed cumulative (private):", values[claimed]?.toString());
sdk.terminate?.();
process.exit(0);
