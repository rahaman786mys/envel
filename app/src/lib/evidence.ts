// Canonical public auction evidence.
// Single source of truth: src/config/97.json (mirror of contracts/deployments/97.json).
// Only PUBLIC, documented values belong here. Never add private investor outcomes.
import deployment from "@/config/97.json";

export type DemoCategory =
  | "LIVE_AUCTION"
  | "COMPLETED_AUCTION"
  | "HISTORICAL_REPLAY"
  | "PROTOTYPE"
  | "ILLUSTRATIVE_EXAMPLE";

export type ContractVersion = "v1" | "v2" | "v3";
export type VerificationStatus = "verified" | "not_verified" | "unknown";
export type EvidenceCompleteness = "complete" | "partial" | "unavailable";

export interface TxRef {
  label: string;
  hash: `0x${string}`;
}

export interface SettlementEvidence {
  settled: boolean;
  failed?: boolean;
  /** exact raw 6-decimal value, e.g. "7100000" (never a float) */
  clearingPriceRaw?: string;
  requestRevealTx?: `0x${string}`;
  settleTx?: `0x${string}`;
}

export interface VestingParams {
  start: string;
  cliff: string;
  duration: string;
}

export interface AuctionParameters {
  reservePriceRaw?: string;
  walletCap?: string;
  closeTime?: number;
  vesting?: VestingParams;
}

export interface ReviewNotes {
  proves: string;
  remainsPublic: string;
  remainsEncrypted: string;
  doesNotProve: string;
}

export interface AuctionEvidence {
  id: string;
  address: `0x${string}`;
  chainId: number;
  network: string;
  version: ContractVersion;
  title: string;
  description: string;
  category: DemoCategory;
  features: string[];
  parameters: AuctionParameters;
  settlement: SettlementEvidence;
  transactions: TxRef[];
  sourceVerification: VerificationStatus;
  provenance: string;
  lastChecked?: string;
  completeness: EvidenceCompleteness;
  missing?: string[];
  reviewNotes?: ReviewNotes;
}

export const CHAIN_ID = 97;
export const EXPLORER = "https://testnet.bscscan.com";
export const addressUrl = (a: string) => `${EXPLORER}/address/${a}`;
export const txUrl = (h: string) => `${EXPLORER}/tx/${h}`;
/** relative link understood by the static app (see AuctionRoom's ?a= handling) */
export const auctionQuery = (a: string) => `?a=${a}`;

/** Exact 6-decimal formatting with integer math only (no floating point). */
export function formatUnits6(raw?: string, decimals = 2): string | undefined {
  if (raw === undefined || raw === "") return undefined;
  if (!/^\d+$/.test(raw)) return undefined;
  const padded = raw.padStart(decimals + 1, "0");
  const whole = padded.slice(0, padded.length - 6);
  const frac = padded.slice(padded.length - 6).slice(0, decimals);
  return `${whole}.${frac}`;
}

export const CATEGORY_META: Record<DemoCategory, { label: string; description: string; tone: string }> = {
  LIVE_AUCTION: {
    label: "Live auction",
    description: "A current deployed auction. Interaction is supported according to its observed on-chain state.",
    tone: "pchip--green",
  },
  COMPLETED_AUCTION: {
    label: "Completed auction",
    description: "A real historical testnet auction with settlement evidence on chain.",
    tone: "pchip--gold",
  },
  HISTORICAL_REPLAY: {
    label: "Historical replay",
    description: "An explanatory presentation of completed activity. Not a new transaction and not live computation.",
    tone: "pchip--teal",
  },
  PROTOTYPE: {
    label: "Prototype",
    description: "A product interface not yet connected to an end-to-end operational implementation.",
    tone: "pchip--wax",
  },
  ILLUSTRATIVE_EXAMPLE: {
    label: "Illustrative example",
    description: "A fictional or educational example, not a blockchain record.",
    tone: "",
  },
};

// The deployment JSON is a plain record: versions differ in which fields they carry.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = deployment.contracts as unknown as Record<string, any>;
const LAST_CHECKED = "2026-12-20";
const PROVENANCE = "contracts/deployments/97.json (mirrored at app/src/config/97.json)";

const v1 = c.EnvelAuction;
const v2 = c.EnvelAuction_v2_quantity_cap_demo;
const v3 = c.EnvelAuction_v3_vesting_demo;
const judge = c.EnvelAuction_JudgeAuction_v3;

export const AUCTIONS: AuctionEvidence[] = [
  {
    id: "v1-settled-demo",
    address: v1.address as `0x${string}`,
    chainId: CHAIN_ID,
    network: "BNB Smart Chain Testnet",
    version: "v1",
    title: "v1 · Confidential price discovery",
    description: "Five sealed bids, encrypted top-3 and leader indices, a single public handle revealed, KMS-verified settlement, winner-blind claims. No vesting exists in v1.",
    category: "COMPLETED_AUCTION",
    features: ["sealed bid", "encrypted top-3", "encrypted leader indices", "only b3 revealed", "KMS proof verified", "winner-blind claim", "encrypted refunds", "seller allocation-only ACL"],
    parameters: { reservePriceRaw: v1.reservePrice, closeTime: Number(v1.closeTime) },
    settlement: {
      settled: true,
      failed: false,
      clearingPriceRaw: v1.clearingPrice,
      requestRevealTx: v1.requestRevealTx as `0x${string}`,
      settleTx: v1.settleTx as `0x${string}`,
    },
    transactions: [
      { label: "requestReveal (only b3)", hash: v1.requestRevealTx as `0x${string}` },
      { label: "settle (KMS proof verified)", hash: v1.settleTx as `0x${string}` },
      ...Object.entries(v1.sealedBids).flatMap(([wallet, b]: [string, any]) => [
        { label: `sealed bid ${b.clear} (${wallet.slice(0, 6)}…${wallet.slice(-4)})`, hash: b.tx as `0x${string}` },
        { label: `claim (refund ${b.refund}, allocation ${b.allocation})`, hash: b.claimTx as `0x${string}` },
      ]),
    ],
    sourceVerification: "verified",
    provenance: PROVENANCE,
    lastChecked: LAST_CHECKED,
    completeness: "complete",
    reviewNotes: {
      proves: "Only b3 was made publicly decryptable; the KMS proof verified on-chain; 2 losing bids remained sealed; winner names were never published.",
      remainsPublic: "Bidder addresses, timing, bid count, wrap activity, clearing price (7.10 cUSDC).",
      remainsEncrypted: "Bid amounts, top-3 values, leader indices, winner identity, refunds, allocations.",
      doesNotProve: "That winners cannot be inferred from claim timing, or that bidders are anonymous. v1 has no vesting.",
    },
  },
  {
    id: "v2-quantity-cap-demo",
    address: v2.address as `0x${string}`,
    chainId: CHAIN_ID,
    network: "BNB Smart Chain Testnet",
    version: "v2",
    title: "v2 · Private quantity and wallet cap",
    description: "Adds an encrypted requested quantity and a wallet cap applied inside FHE at claim. A 50-token request received 25; 20 → 20; 10 → 10.",
    category: "COMPLETED_AUCTION",
    features: ["encrypted quantity", "wallet cap in FHE", "winner-blind claim", "only b3 revealed"],
    parameters: { reservePriceRaw: v2.reservePrice, walletCap: v2.walletCap, closeTime: Number(v2.closeTime) },
    settlement: {
      settled: true,
      failed: false,
      clearingPriceRaw: v2.clearingPrice,
      requestRevealTx: v2.requestRevealTx as `0x${string}`,
      settleTx: v2.settleTx as `0x${string}`,
    },
    transactions: [
      { label: "requestReveal (only b3)", hash: v2.requestRevealTx as `0x${string}` },
      { label: "settle (KMS proof verified)", hash: v2.settleTx as `0x${string}` },
      ...Object.values(v2.claims).map((cl: any) => ({ label: `claim (refund ${cl.refund}, allocation ${cl.allocation})`, hash: cl.claimTx as `0x${string}` })),
    ],
    sourceVerification: "not_verified",
    provenance: PROVENANCE,
    lastChecked: LAST_CHECKED,
    completeness: "partial",
    missing: ["Sourcify source verification for this deployment"],
    reviewNotes: {
      proves: "Allocation = min(quantity, cap) computed in FHE: a 50-token request received 25, while 20 and 10 requests received 20 and 10.",
      remainsPublic: "Same public fields as v1 plus the public wallet cap.",
      remainsEncrypted: "Quantities, bids, allocations, refunds.",
      doesNotProve: "That each address is a distinct person (the allowlist is per address).",
    },
  },
  {
    id: "v3-vesting-demo",
    address: v3.address as `0x${string}`,
    chainId: CHAIN_ID,
    network: "BNB Smart Chain Testnet",
    version: "v3",
    title: "v3 · Confidential vesting",
    description: "Adds private linear vesting over the encrypted allocation. Claimed and claimable amounts stay encrypted; repeated claims stop at fullyClaimed. No delivery token in this MVP.",
    category: "COMPLETED_AUCTION",
    features: ["encrypted quantity", "wallet cap in FHE", "confidential vesting", "repeatable private claims", "only b3 revealed"],
    parameters: { reservePriceRaw: v3.reservePrice, walletCap: v3.walletCap, closeTime: Number(v3.closeTime), vesting: { start: "at close", cliff: "120s", duration: "600s" } },
    settlement: {
      settled: true,
      failed: false,
      clearingPriceRaw: v3.clearingPrice,
      requestRevealTx: v3.requestRevealTx as `0x${string}`,
      settleTx: v3.settleTx as `0x${string}`,
    },
    transactions: [
      { label: "requestReveal (only b3)", hash: v3.requestRevealTx as `0x${string}` },
      { label: "settle (KMS proof verified)", hash: v3.settleTx as `0x${string}` },
      ...Object.values(v3.bids).map((b: any) => ({ label: `sealed bid ${b.bid} (qty ${b.qty})`, hash: b.tx as `0x${string}` })),
      ...Object.values(v3.bids).map((b: any) => ({ label: `claim (refund ${b.refund}, allocation ${b.allocation})`, hash: b.claimTx as `0x${string}` })),
    ],
    sourceVerification: "not_verified",
    provenance: PROVENANCE,
    lastChecked: LAST_CHECKED,
    completeness: "partial",
    missing: ["Sourcify source verification for this deployment"],
    reviewNotes: {
      proves: "Vested and claimable amounts were computed in FHE over the encrypted allocation; repeated private claims stopped at fullyClaimed; the seller never saw vesting balances.",
      remainsPublic: "Vesting schedule (start, cliff, duration), clearing price (6.00 cUSDC).",
      remainsEncrypted: "Vested, claimed and claimable amounts per bidder.",
      doesNotProve: "That tokens were delivered on-chain: vesting is an encrypted internal ledger in this MVP.",
    },
  },
  {
    id: "judge-v3",
    address: judge.address as `0x${string}`,
    chainId: CHAIN_ID,
    network: "BNB Smart Chain Testnet",
    version: "v3",
    title: "Judge Auction · LUMEN GENESIS",
    description: "The current live auction. Anyone can mint mock USDC, wrap to cUSDC, seal a quantity and a price. It closes Jan 18 2027 12:00 UTC and settles Jan 19, after the hackathon submission deadline.",
    category: "LIVE_AUCTION",
    features: ["open to anyone", "encrypted quantity", "wallet cap 100", "30-day vesting from close", "settles Jan 19"],
    parameters: { reservePriceRaw: judge.reservePrice, walletCap: judge.walletCap, closeTime: Number(judge.closeTime), vesting: { start: "at close (Jan 18 2027)", cliff: "0s", duration: "30 days" } },
    settlement: { settled: false },
    transactions: [],
    sourceVerification: "verified",
    provenance: PROVENANCE,
    lastChecked: LAST_CHECKED,
    completeness: "complete",
  },
];

export const LIVE_AUCTION_ID = "judge-v3";
/** Flagship completed demo for a future 90-second judge experience (see docs/DEMO-EVIDENCE.md). */
export const FLAGSHIP_COMPLETED_AUCTION_ID = "v3-vesting-demo";

export const byId = (id: string): AuctionEvidence | undefined => AUCTIONS.find((a) => a.id === id);
export const byAddress = (address?: string): AuctionEvidence | undefined =>
  address ? AUCTIONS.find((a) => a.address.toLowerCase() === address.toLowerCase()) : undefined;
export const liveAuction = () => byId(LIVE_AUCTION_ID)!;
export const completedAuctions = () => AUCTIONS.filter((a) => a.category === "COMPLETED_AUCTION");
