// Illustrative comparison dataset and its presentation-only outcome.
//
// This is a fictional example, never blockchain evidence. It deliberately lives
// apart from `evidence.ts`: nothing here carries an address, transaction hash or
// deployment identity, and nothing here may be merged with the flagship record.
// The settlement rule it demonstrates is ENVEL's documented stop-out uniform
// price: three winning positions, clearing at the third-highest qualifying bid.
import { formatTokenAmount } from "./format";

export interface IllustrativeBid {
  name: string;
  note: string;
  /** exact 6-decimal base units, like an on-chain amount */
  priceRaw: bigint;
  /** requested quantity, not a guaranteed allocation */
  quantity: number;
}

/** ENVEL settles with three winning positions (top three qualifying bids). */
export const WINNING_POSITIONS = 3;

/** Four fictional, eligible participants with distinct prices above reserve. */
export const ILLUSTRATIVE_BIDS: readonly IllustrativeBid[] = [
  { name: "Fund A", note: "illustrative participant", priceRaw: 9_800_000n, quantity: 40_000 },
  { name: "Treasury B", note: "illustrative participant", priceRaw: 8_400_000n, quantity: 60_000 },
  { name: "Angel C", note: "illustrative participant", priceRaw: 7_100_000n, quantity: 25_000 },
  { name: "Fund D", note: "illustrative participant", priceRaw: 6_400_000n, quantity: 50_000 },
];

/** Assumptions shown with the illustration so no view implies real auction data. */
export const ILLUSTRATIVE_ASSUMPTIONS = [
  "Four fictional eligible participants",
  "Three winning positions",
  "All four bids meet reserve; prices are distinct",
  "Quantities are requested, not guaranteed allocations",
  "Illustrative only — not blockchain data",
] as const;

export interface IllustrativeResult {
  /** bids ordered by price, highest first */
  ranked: IllustrativeBid[];
  /** third-highest price; undefined when fewer than three bids qualify */
  clearingPriceRaw?: bigint;
  bids: number;
  winners: string[];
  losers: string[];
}

/**
 * Presentation-only stop-out result for the fictional book.
 * Uses exact integer base units; no floating-point money math.
 * Equal prices are not modelled beyond a stable name sort: the example's
 * prices are distinct by construction.
 */
export function illustrativeResult(bids: readonly IllustrativeBid[] = ILLUSTRATIVE_BIDS): IllustrativeResult {
  const ranked = [...bids].sort((a, b) =>
    a.priceRaw === b.priceRaw ? a.name.localeCompare(b.name) : a.priceRaw > b.priceRaw ? -1 : 1,
  );
  const clearingPriceRaw = ranked.length >= WINNING_POSITIONS ? ranked[WINNING_POSITIONS - 1].priceRaw : undefined;
  const winners = clearingPriceRaw === undefined ? [] : ranked.slice(0, WINNING_POSITIONS).map((b) => b.name);
  return {
    ranked,
    clearingPriceRaw,
    bids: ranked.length,
    winners,
    losers: ranked.slice(winners.length).map((b) => b.name),
  };
}

/** Display string for the illustrative clearing price, e.g. "7.10". */
export function illustrativeClearing(display = 2): string {
  const { clearingPriceRaw } = illustrativeResult();
  return clearingPriceRaw === undefined ? "…" : formatTokenAmount(clearingPriceRaw, 6, display);
}
