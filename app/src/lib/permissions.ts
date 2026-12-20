// Presentation-level permission matrix.
//
// Single source for human-readable access descriptions across the role explorer,
// privacy tables, Passport and Glass Vault receipt. It describes the documented
// contract ACL only; it grants nothing and is not read by the contracts.
import type { VersionCapabilities } from "./versions";

/** What a role can read, in presentation terms. */
export type Access = "public" | "own" | "delivery" | "none" | "optional";
export type RoleId = "public" | "investor" | "issuer" | "auditor";

export interface PermissionRow {
  id: string;
  row: string;
  public: Access;
  investor: Access;
  issuer: Access;
  auditor: Access;
  /** personal-decryption label for the investor column, e.g. "Own bid" */
  ownLabel?: string;
  note?: string;
  /** hide the row when the selected version lacks this capability */
  requires?: "quantity" | "vesting";
}

/**
 * Documented ACL semantics:
 * - bidder: decrypts only their own inputs and outcomes with their wallet;
 * - seller: delivery access to winning allocations, no path to prices/refunds/balances;
 * - auditor: only if the deployment grants that scope, never a blanket view;
 * - ranking state: consumed by FHE, never decryptable by any role;
 * - winner list: not published; wallet activity remains public.
 */
export const PERMISSION_ROWS: readonly PermissionRow[] = [
  { id: "params", row: "Contract rules, reserve, cap, vesting schedule", public: "public", investor: "public", issuer: "public", auditor: "public" },
  { id: "wallet", row: "Wallet addresses, timing, bid count, wrap activity", public: "public", investor: "public", issuer: "public", auditor: "public" },
  { id: "price", row: "Clearing price (once settled)", public: "public", investor: "public", issuer: "public", auditor: "public" },
  { id: "ranking", row: "Encrypted ranking state (top-3, leader indices)", public: "none", investor: "none", issuer: "none", auditor: "none", note: "Computed inside FHE and never published; only the clearing price is intentionally made publicly decryptable." },
  { id: "bid", row: "Bid price", public: "none", investor: "own", issuer: "none", auditor: "optional", ownLabel: "Own bid" },
  { id: "qty", row: "Requested quantity", public: "none", investor: "own", issuer: "none", auditor: "optional", ownLabel: "Own quantity", requires: "quantity" },
  { id: "alloc", row: "Allocation", public: "none", investor: "own", issuer: "delivery", auditor: "optional", ownLabel: "Own allocation" },
  { id: "refund", row: "Refund", public: "none", investor: "own", issuer: "none", auditor: "optional", ownLabel: "Own refund" },
  { id: "vesting", row: "Vesting balance", public: "none", investor: "own", issuer: "none", auditor: "optional", ownLabel: "Own balance", requires: "vesting" },
  { id: "claimed", row: "Claimed balance", public: "none", investor: "own", issuer: "none", auditor: "optional", ownLabel: "Own claimed", requires: "vesting" },
  { id: "winner", row: "Winner list", public: "none", investor: "none", issuer: "none", auditor: "none", note: "The contract does not publish a winner list. Wallet activity remains public, and small auctions may permit inference." },
];

export const ACCESS_LABEL: Record<Access, string> = {
  public: "Public",
  own: "Own value only",
  delivery: "Winning allocations, delivery only",
  none: "No access",
  optional: "Optional auditor access",
};

/** Access label for a role in one row, e.g. "Own bid" or "Delivery-only access". */
export function accessLabel(row: PermissionRow, role: RoleId): string {
  const a = row[role];
  if (a === "own") return row.ownLabel ?? "Own value";
  if (a === "delivery") return "Delivery-only access";
  if (a === "optional") return "Optional";
  if (a === "public") return "Yes";
  return "No";
}

/** Rows that apply to a deployment's capabilities (hides quantity/vesting rows where absent). */
export function permissionRowsFor(caps?: Pick<VersionCapabilities, "quantity" | "vesting">): PermissionRow[] {
  if (!caps) return [...PERMISSION_ROWS];
  return PERMISSION_ROWS.filter((r) => (r.requires === "quantity" ? caps.quantity : r.requires === "vesting" ? caps.vesting : true));
}

/** Rows whose value is not public, for confidential summaries such as the Passport. */
export function confidentialRows(caps?: Pick<VersionCapabilities, "quantity" | "vesting">): PermissionRow[] {
  return permissionRowsFor(caps).filter((r) => r.public !== "public" && r.id !== "ranking" && r.id !== "winner");
}
