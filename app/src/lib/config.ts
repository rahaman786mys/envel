import fs from "node:fs";
import path from "node:path";

// Single source of truth for ENVEL addresses: contracts/deployments/97.json
export const CHAIN_ID = 97 as const;
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://bsc-testnet-rpc.publicnode.com";
export const BSC_TESTNET = {
  id: 97,
  name: "BNB Smart Chain Testnet",
  nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: "BscScan Testnet", url: "https://testnet.bscscan.com" } },
  testnet: true,
} as const;

export const CUSDC_ADDRESS = (process.env.NEXT_PUBLIC_CUSDC_ADDRESS ||
  "0xbD875FBC6048461f703691793049Da082CeF9e78") as `0x${string}`;
export const USDCMOCK_ADDRESS = (process.env.NEXT_PUBLIC_USDCMOCK_ADDRESS ||
  "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc") as `0x${string}`;

function readDeployment(): { EnvelAuction?: `0x${string}` } {
  try {
    const p = path.resolve(process.cwd(), "..", "contracts", "deployments", "97.json");
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    return { EnvelAuction: j.contracts?.EnvelAuction?.address };
  } catch {
    return {};
  }
}
const deployment = readDeployment();
export const AUCTION_ADDRESS = (process.env.NEXT_PUBLIC_AUCTION_ADDRESS ||
  deployment.EnvelAuction ||
  "0x0000000000000000000000000000000000000000") as `0x${string}`;

export const auctionAbi = [
  { type: "function", name: "phase", inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view" },
  { type: "function", name: "bidCount", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "clearingPrice", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "reservePrice", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "closeTime", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "failed", inputs: [], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "bidderAt", inputs: [{ type: "uint64" }], outputs: [{ type: "address" }], stateMutability: "view" },
  { type: "function", name: "hasBid", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "claimed", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "b3Handle", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "bidOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "refundOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "allocationOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "requestReveal", inputs: [], outputs: [], stateMutability: "nonpayable" },
  {
    type: "function",
    name: "settle",
    inputs: [{ name: "abiEncodedClearValues", type: "bytes" }, { name: "decryptionProof", type: "bytes" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  { type: "function", name: "claim", inputs: [], outputs: [], stateMutability: "nonpayable" },
] as const;

export const cusdcAbi = [
  {
    type: "function",
    name: "confidentialTransferAndCall",
    inputs: [
      { name: "to", type: "address" },
      { name: "encryptedAmount", type: "bytes32" },
      { name: "inputProof", type: "bytes" },
      { name: "data", type: "bytes" },
    ],
    outputs: [{ type: "bytes32" }],
    stateMutability: "nonpayable",
  },
  { type: "function", name: "confidentialBalanceOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "setOperator", inputs: [{ type: "address" }, { type: "uint48" }], outputs: [], stateMutability: "nonpayable" },
] as const;

export const usdcMockAbi = [
  { type: "function", name: "mint", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "approve", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable" },
  { type: "function", name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
] as const;
