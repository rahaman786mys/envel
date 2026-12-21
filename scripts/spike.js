// ENVEL chain-97 spike: encrypt a bid with the Zama SDK and submit it to the live auction.
// Usage: node spike.js
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ZamaSDK } from "@zama-fhe/sdk";
import { node } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/viem";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import fs from "node:fs";

const keyFile = process.env.ENVEL_KEY_FILE;
if (!keyFile) throw new Error("set ENVEL_KEY_FILE to a local key file path (never commit it)");
const pk = fs.readFileSync(keyFile, "utf8").trim();
const account = privateKeyToAccount(pk.startsWith("0x") ? pk : "0x" + pk);
console.log("account", account.address);

const RPC = "https://bsc-testnet-rpc.publicnode.com";
const CHAIN = {
  id: 97,
  name: "BNB Smart Chain Testnet",
  nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
  blockExplorers: { default: { name: "BscScan", url: "https://testnet.bscscan.com" } },
  testnet: true,
};

const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC) });
const walletClient = createWalletClient({ chain: CHAIN, transport: http(RPC), account });

const chain = { ...bscTestnet, network: RPC } ;
console.log("bscTestnet preset", JSON.stringify(bscTestnet));

const config = createConfig({
  chains: [chain],
  publicClient,
  walletClient,
  relayers: { [chain.id]: node() },
});

const sdk = new ZamaSDK(config);
const CUSDC = "0xbD875FBC6048461f703691793049Da082CeF9e78";
const token = sdk.createToken(CUSDC);

// 1) encrypt a bid amount bound to the cUSDC contract + this user
const bid = BigInt(process.env.BID_AMOUNT || "6000000"); // 6 decimals
const enc = await sdk.encrypt({
  values: [{ type: "euint64", value: bid }],
  contractAddress: CUSDC,
  userAddress: account.address,
});
console.log("encryptedValues", enc.encryptedValues, "proof len", enc.inputProof.length);

// 2) submit via confidentialTransferAndCall(to=auction, amount, data)
const AUCTION = process.env.AUCTION || "0x279245b442f3187314a5d4Ba077F900Ed8c67d84";
const res = await token.confidentialTransferAndCall(AUCTION, bid, "0x");
console.log("transferAndCall result", res);
sdk.terminate?.();
process.exit(0);



