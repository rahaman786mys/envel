import { describe, expect, it } from "vitest";
import { AUCTION_STATE_META, PHASE_LABELS, phaseDetail, phaseLabel } from "@/lib/evidence";

describe("lifecycle wording", () => {
  it("keeps the contract phase order", () => {
    expect(PHASE_LABELS).toEqual(["Open", "Closed", "Revealed", "Settled", "Failed", "Cancelled"]);
    expect(phaseLabel(0)).toBe("Open");
    expect(phaseLabel(2)).toBe("Revealed");
    expect(phaseLabel(99)).toBe("Unknown");
    expect(phaseLabel(undefined)).toBeUndefined();
  });

  it("places public decryption at requestReveal, before settlement", () => {
    const revealed = phaseDetail(2)!;
    expect(revealed).toMatch(/requestReveal/i);
    expect(revealed).toMatch(/publicly decryptable/i);
    expect(revealed).toMatch(/awaiting settlement/i);
    const settled = phaseDetail(3)!;
    expect(settled).toMatch(/KMS proof/i);
    expect(settled).toMatch(/checked on chain/i);
  });

  it("does not equate refund entitlement with a completed transfer", () => {
    expect(phaseDetail(4)).toMatch(/entitled/i);
    expect(phaseDetail(4)).toMatch(/not a completed transfer/i);
    expect(AUCTION_STATE_META.FAILED.description).toMatch(/entitled/i);
    expect(AUCTION_STATE_META.FAILED.description).not.toMatch(/fully refunded/i);
  });

  it("does not claim a recorded-but-unsettled auction is currently open", () => {
    expect(AUCTION_STATE_META.OPEN.description).toMatch(/read from the contract/i);
    expect(AUCTION_STATE_META.OPEN.description).not.toMatch(/accepting sealed bids/i);
  });

  it("marks unknown phases as unavailable instead of inventing a state", () => {
    expect(phaseDetail(42)).toBe("Unavailable");
    expect(phaseDetail(undefined)).toBeUndefined();
  });
});
