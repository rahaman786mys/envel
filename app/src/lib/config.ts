// Single source of truth for ENVEL addresses: contracts/deployments/97.json
// (Client bundles must not import fs/path: keep this file server-only.)
export const CHAIN_ID = 97 as const;
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const asset = (p: string) => `${BASE_PATH}${p}`;

// Single source of truth: src/config/97.json (mirror of contracts/deployments/97.json)
import deployment from "@/config/97.json";
// RPC endpoints: primary + fallbacks. Override with NEXT_PUBLIC_RPC_URLS (comma-separated) or NEXT_PUBLIC_RPC_URL.
export const RPC_URLS = (process.env.NEXT_PUBLIC_RPC_URLS || process.env.NEXT_PUBLIC_RPC_URL ||
  "https://bsc-testnet-rpc.publicnode.com,https://data-seed-prebsc-1-s1.bnbchain.org:8545,https://data-seed-prebsc-2-s1.bnbchain.org:8545,https://bsc-testnet.drpc.org")
  .split(",").map((s) => s.trim()).filter(Boolean);
export const RPC_URL = RPC_URLS[0];
export const BSC_TESTNET = {
  id: 97,
  name: "BNB Smart Chain Testnet",
  nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
  rpcUrls: { default: { http: RPC_URLS } },
  blockExplorers: { default: { name: "BscScan Testnet", url: "https://testnet.bscscan.com" } },
  testnet: true,
} as const;

export const CUSDC_ADDRESS = (process.env.NEXT_PUBLIC_CUSDC_ADDRESS ||
  "0xbD875FBC6048461f703691793049Da082CeF9e78") as `0x${string}`;
export const USDCMOCK_ADDRESS = (process.env.NEXT_PUBLIC_USDCMOCK_ADDRESS ||
  "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc") as `0x${string}`;

export const AUCTION_ADDRESS = (process.env.NEXT_PUBLIC_AUCTION_ADDRESS ||
  deployment.judgeAuction) as `0x${string}`; // Judge Auction v3, sourced from config/97.json
export const DEMO_SETTLED_AUCTION = "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39" as `0x${string}`; // settled 5-bid demo (v1)

export const auctionAbi = [
  { type: "function", name: "phase", inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view" },
  { type: "function", name: "bidCount", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "clearingPrice", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "reservePrice", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "walletCap", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "vestingStart", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "cliffDuration", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "vestingDuration", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "fullyClaimed", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "claimableOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "claimedOf", inputs: [{ type: "address" }], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "claimVested", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "nonpayable" },
  { type: "function", name: "quantityCommitted", inputs: [{ type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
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
  { type: "function", name: "closeTime", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "failed", inputs: [], outputs: [{ type: "bool" }], stateMutability: "view" },
  { type: "function", name: "settled", inputs: [], outputs: [{ type: "bool" }], stateMutability: "view" },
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
