import { describe, expect, it } from "vitest";
import {
  AUCTIONS,
  CATEGORY_META,
  FLAGSHIP_COMPLETED_AUCTION_ID,
  LIVE_AUCTION_ID,
  byAddress,
  byId,
  completedAuctions,
  formatUnits6,
  liveAuction,
} from "@/lib/evidence";

describe("evidence integrity", () => {
  it("has unique addresses and ids", () => {
    const addrs = AUCTIONS.map((a) => a.address.toLowerCase());
    expect(new Set(addrs).size).toBe(addrs.length);
    const ids = AUCTIONS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses full 20-byte addresses and 32-byte hashes", () => {
    for (const a of AUCTIONS) {
      expect(a.address).toMatch(/^0x[0-9a-fA-F]{40}$/);
      for (const t of a.transactions) expect(t.hash).toMatch(/^0x[0-9a-fA-F]{64}$/);
      if (a.settlement.requestRevealTx) expect(a.settlement.requestRevealTx).toMatch(/^0x[0-9a-fA-F]{64}$/);
      if (a.settlement.settleTx) expect(a.settlement.settleTx).toMatch(/^0x[0-9a-fA-F]{64}$/);
    }
  });

  it("ties every historical clearing price to exactly one deployment", () => {
    const priced = AUCTIONS.filter((a) => a.settlement.clearingPriceRaw);
    for (const a of priced) {
      expect(a.settlement.settled).toBe(true);
      expect(a.category).toBe("COMPLETED_AUCTION");
    }
    expect(new Set(priced.map((a) => a.address)).size).toBe(priced.length);
  });

  it("contains no private outcome fields", () => {
    const forbidden = ["privateKey", "seed", "refundOf", "allocationOf", "claimableOf", "decrypted"];
    const json = JSON.stringify(AUCTIONS);
    for (const f of forbidden) expect(json.includes(f)).toBe(false);
  });

  it("marks exactly one live auction and it is not settled", () => {
    const live = AUCTIONS.filter((a) => a.category === "LIVE_AUCTION");
    expect(live).toHaveLength(1);
    expect(live[0].id).toBe(LIVE_AUCTION_ID);
    expect(live[0].settlement.settled).toBe(false);
    expect(live[0].settlement.clearingPriceRaw).toBeUndefined();
    expect(liveAuction().address).toMatch(/^0x/);
  });

  it("selects auctions by address (case-insensitive)", () => {
    const v1 = completedAuctions()[0];
    expect(byAddress(v1.address)?.id).toBe(v1.id);
    expect(byAddress(v1.address.toUpperCase().replace("0X", "0x"))?.id).toBe(v1.id);
    expect(byAddress("0x0000000000000000000000000000000000000000")).toBeUndefined();
    expect(byAddress(undefined)).toBeUndefined();
  });

  it("keeps the flagship a completed auction that is not the live one", () => {
    const flagship = byId(FLAGSHIP_COMPLETED_AUCTION_ID);
    expect(flagship).toBeDefined();
    expect(flagship!.category).toBe("COMPLETED_AUCTION");
    expect(flagship!.id).not.toBe(LIVE_AUCTION_ID);
  });

  it("has a label for every category", () => {
    for (const a of AUCTIONS) expect(CATEGORY_META[a.category].label.length).toBeGreaterThan(3);
  });

  it("formats clearing prices with 2 decimals", () => {
    expect(formatUnits6("7100000")).toBe("7.10");
    expect(formatUnits6("6000000")).toBe("6.00");
    expect(formatUnits6(undefined)).toBeUndefined();
  });
});
