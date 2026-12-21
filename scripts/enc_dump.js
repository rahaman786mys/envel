// Dumps an encrypted input + proof for a given amount, bound to cUSDC + a user, for local fork debugging.
import { ZamaSDK } from "@zama-fhe/sdk";
import { node } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/viem";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { createPublicClient, createWalletClient, fallback, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import fs from "node:fs";

const RPCS = (process.env.RPC || "https://bsc-testnet-rpc.publicnode.com,https://data-seed-prebsc-1-s1.bnbchain.org:8545,https://data-seed-prebsc-2-s1.bnbchain.org:8545,https://bsc-testnet.drpc.org")
  .split(",").map((s) => s.trim()).filter(Boolean);
const RPC = RPCS[0];
const CHAIN = {
  id: 97, name: "BNB Smart Chain Testnet",
  nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
  rpcUrls: { default: { http: [RPC] } }, testnet: true,
};
const publicClient = createPublicClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))) });
const keyFile = process.env.ENVEL_KEY_FILE || process.env.KEY_FILE;
if (!keyFile) throw new Error("set ENVEL_KEY_FILE to a local key file path (never commit it)");
const pk = fs.readFileSync(keyFile, "utf8").trim();
const account = privateKeyToAccount(pk.startsWith("0x") ? pk : "0x" + pk);
const walletClient = createWalletClient({ chain: CHAIN, transport: fallback(RPCS.map((u) => http(u))), account });
const chain = { ...bscTestnet, network: RPC };
const config = createConfig({ chains: [chain], publicClient, walletClient, relayers: { [chain.id]: node() } });
const sdk = new ZamaSDK(config);

const CUSDC = "0xbD875FBC6048461f703691793049Da082CeF9e78";
const user = process.argv[2];
const amount = BigInt(process.argv[3] || "1");
const enc = await sdk.encrypt({
  values: [{ type: "euint64", value: amount }],
  contractAddress: CUSDC,
  userAddress: user,
});
fs.writeFileSync(process.env.ENC_INPUT_OUT || "enc-input.json", JSON.stringify({ user, amount: amount.toString(), handle: enc.encryptedValues[0], proof: enc.inputProof }, null, 2));
console.log("saved enc-input.json", enc.encryptedValues[0], "proofLen", enc.inputProof.length);
process.exit(0);
