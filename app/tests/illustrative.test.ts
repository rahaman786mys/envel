import { describe, expect, it } from "vitest";
import {
  ILLUSTRATIVE_ASSUMPTIONS,
  ILLUSTRATIVE_BIDS,
  WINNING_POSITIONS,
  illustrativeClearing,
  illustrativeResult,
} from "@/lib/illustrative";
import { formatTokenAmount } from "@/lib/format";
import { AUCTIONS, FLAGSHIP_COMPLETED_AUCTION_ID, byId } from "@/lib/evidence";

describe("illustrative comparison dataset", () => {
  it("has the documented fictional input values", () => {
    expect(ILLUSTRATIVE_BIDS.map((b) => [b.name, b.priceRaw, b.quantity])).toEqual([
      ["Fund A", 9_800_000n, 40_000],
      ["Treasury B", 8_400_000n, 60_000],
      ["Angel C", 7_100_000n, 25_000],
      ["Fund D", 6_400_000n, 50_000],
    ]);
    expect(ILLUSTRATIVE_ASSUMPTIONS.length).toBeGreaterThanOrEqual(5);
  });

  it("settles the top three positions with the third-highest price", () => {
    const r = illustrativeResult();
    expect(r.ranked.map((b) => b.name)).toEqual(["Fund A", "Treasury B", "Angel C", "Fund D"]);
    expect(r.winners).toEqual(["Fund A", "Treasury B", "Angel C"]);
    expect(r.losers).toEqual(["Fund D"]);
    expect(r.clearingPriceRaw).toBe(7_100_000n);
    expect(formatTokenAmount(r.clearingPriceRaw, 6, 2)).toBe("7.10");
    expect(illustrativeClearing()).toBe("7.10");
    expect(WINNING_POSITIONS).toBe(3);
  });

  it("counts four illustrative bids", () => {
    expect(illustrativeResult().bids).toBe(4);
  });

  it("derives the same result from the same dataset for both views", () => {
    // Both modes render ILLUSTRATIVE_BIDS; there is no second dataset to drift.
    expect(illustrativeResult(ILLUSTRATIVE_BIDS)).toEqual(illustrativeResult());
    expect(illustrativeResult() === illustrativeResult()).toBe(false); // fresh object, same values
    expect(illustrativeResult().winners).toEqual(illustrativeResult().winners);
  });

  it("carries no chain attribution: no address, hash or deployment identity", () => {
    const json = JSON.stringify(ILLUSTRATIVE_BIDS.map((b) => [b.name, b.note, b.priceRaw.toString(), b.quantity]));
    expect(json).not.toMatch(/0x[0-9a-f]{6,}/i);
    expect(json.toLowerCase()).not.toContain("sourcify");
    expect(json.toLowerCase()).not.toContain("bscscan");
    const r = illustrativeResult() as unknown as Record<string, unknown>;
    expect(Object.keys(r).sort()).toEqual(["bids", "clearingPriceRaw", "losers", "ranked", "winners"]);
    expect("address" in r).toBe(false);
    expect("transaction" in r).toBe(false);
  });

  it("degrades honestly below three qualifying bids", () => {
    const r = illustrativeResult(ILLUSTRATIVE_BIDS.slice(0, 2));
    expect(r.clearingPriceRaw).toBeUndefined();
    expect(r.winners).toEqual([]);
    expect(illustrativeResult(ILLUSTRATIVE_BIDS.slice(0, 3)).clearingPriceRaw).toBe(7_100_000n);
  });
});

describe("illustrative example stays separate from historical evidence", () => {
  it("flagship remains 3 bids / 6.00 cUSDC", () => {
    const flagship = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
    const bids = flagship.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
    expect(bids).toBe(3);
    expect(formatTokenAmount(flagship.settlement.clearingPriceRaw, 6, 2)).toBe("6.00");
    expect(illustrativeClearing()).not.toBe(formatTokenAmount(flagship.settlement.clearingPriceRaw, 6, 2));
  });

  it("v1 historical 7.10 cUSDC is a separate record despite the numeric coincidence", () => {
    const v1 = byId("v1-settled-demo")!;
    expect(formatTokenAmount(v1.settlement.clearingPriceRaw, 6, 2)).toBe("7.10");
    expect(formatTokenAmount(v1.settlement.clearingPriceRaw, 6, 2)).toBe(illustrativeClearing());
    // Same number, different worlds: the illustrative result has no address, the record does.
    expect(v1.address).toMatch(/^0x[0-9a-fA-F]{40}$/);
    expect("address" in (illustrativeResult() as unknown as Record<string, unknown>)).toBe(false);
    expect(AUCTIONS.some((a) => a.title.includes("illustrative participant"))).toBe(false);
  });
});
