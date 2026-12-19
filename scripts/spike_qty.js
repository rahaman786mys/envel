// ENVEL v2 demo: commit an encrypted quantity, then seal an encrypted bid.
// Usage: AUCTION=0x... KEY_FILE=... BID_AMOUNT=6000000 BID_QTY=50 node spike_qty.js
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ZamaSDK } from "@zama-fhe/sdk";
import { node } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/viem";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import fs from "node:fs";

const RPC = "https://bsc-testnet-rpc.publicnode.com";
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

const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC) });
const walletClient = createWalletClient({ chain: CHAIN, transport: http(RPC), account });
const chain = { ...bscTestnet, network: RPC };
const config = createConfig({ chains: [chain], publicClient, walletClient, relayers: { [chain.id]: node() } });
const sdk = new ZamaSDK(config);
const token = sdk.createToken(CUSDC);

console.log("account", account.address, "amount", amount.toString(), "qty", qty.toString());

// 1) encrypted quantity (bound to the auction contract + bidder)
const encQ = await sdk.encrypt({
  values: [{ type: "euint64", value: qty }],
  contractAddress: AUCTION,
  userAddress: account.address,
});
const hQ = await walletClient.writeContract({
  address: AUCTION,
  abi: [
    {
      type: "function",
      name: "commitQuantity",
      inputs: [
        { name: "encryptedQuantity", type: "bytes32" },
        { name: "inputProof", type: "bytes" },
      ],
      outputs: [],
      stateMutability: "nonpayable",
    },
  ],
  functionName: "commitQuantity",
  args: [encQ.encryptedValues[0], encQ.inputProof],
});
await publicClient.waitForTransactionReceipt({ hash: hQ });
console.log("commitQuantity tx", hQ);

// 2) sealed bid via confidentialTransferAndCall (encrypted amount bound to cUSDC + bidder)
const res = await token.confidentialTransferAndCall(AUCTION, amount, "0x");
console.log("bid result", JSON.stringify(res, (k, v) => (typeof v === "bigint" ? v.toString() : v)));
sdk.terminate?.();
process.exit(0);
