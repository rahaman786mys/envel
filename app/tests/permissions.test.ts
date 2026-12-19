import { describe, expect, it } from "vitest";
import {
  ACCESS_LABEL,
  PERMISSION_ROWS,
  accessLabel,
  confidentialRows,
  permissionRowsFor,
} from "@/lib/permissions";
import { VERSION_CAPABILITIES } from "@/lib/versions";

describe("presentation permission matrix", () => {
  it("covers every brief category", () => {
    const rows = PERMISSION_ROWS.map((r) => r.row).join(" | ");
    for (const need of [
      "Bid price",
      "Requested quantity",
      "ranking state",
      "Allocation",
      "Refund",
      "Vesting balance",
      "Claimed balance",
      "Clearing price",
      "reserve, cap, vesting schedule",
      "Wallet addresses",
      "Winner list",
    ]) {
      expect(rows).toContain(need);
    }
  });

  it("never claims a blanket view for the auditor", () => {
    for (const row of PERMISSION_ROWS) {
      expect(row.auditor === "optional" || row.auditor === "public" || row.auditor === "none").toBe(true);
    }
    expect(ACCESS_LABEL.optional).toMatch(/optional/i);
  });

  it("keeps issuer access to allocation delivery only, not prices or refunds", () => {
    const alloc = PERMISSION_ROWS.find((r) => r.id === "alloc")!;
    const bid = PERMISSION_ROWS.find((r) => r.id === "bid")!;
    const refund = PERMISSION_ROWS.find((r) => r.id === "refund")!;
    expect(alloc.issuer).toBe("delivery");
    expect(bid.issuer).toBe("none");
    expect(refund.issuer).toBe("none");
    expect(accessLabel(alloc, "issuer")).toBe("Delivery-only access");
  });

  it("does not describe allocations as bidder-only", () => {
    const alloc = PERMISSION_ROWS.find((r) => r.id === "alloc")!;
    const text = ["public", "investor", "issuer", "auditor"].map((r) => accessLabel(alloc, r as "public")).join(" ").toLowerCase();
    expect(text).not.toMatch(/bidder[- ]only/);
    expect(text).toContain("delivery");
  });

  it("describes the winner list as unpublished, not hidden from every observer", () => {
    const winner = PERMISSION_ROWS.find((r) => r.id === "winner")!;
    expect(winner.note).toMatch(/does not publish a winner list/i);
    expect(winner.note).toMatch(/wallet activity remains public/i);
  });

  it("is version-specific: quantity rows only in v2/v3, vesting rows only in v3", () => {
    expect(permissionRowsFor(VERSION_CAPABILITIES.v1).some((r) => r.requires === "quantity")).toBe(false);
    expect(permissionRowsFor(VERSION_CAPABILITIES.v1).some((r) => r.requires === "vesting")).toBe(false);
    expect(permissionRowsFor(VERSION_CAPABILITIES.v2).some((r) => r.requires === "quantity")).toBe(true);
    expect(permissionRowsFor(VERSION_CAPABILITIES.v2).some((r) => r.requires === "vesting")).toBe(false);
    expect(permissionRowsFor(VERSION_CAPABILITIES.v3).some((r) => r.requires === "vesting")).toBe(true);
    expect(confidentialRows(VERSION_CAPABILITIES.v1).map((r) => r.id)).not.toContain("vesting");
    expect(confidentialRows(VERSION_CAPABILITIES.v3).map((r) => r.id)).toContain("vesting");
  });
});
