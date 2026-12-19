// Version capability matrix — the single source for version-specific UI claims.
// Mirrors docs/DEMO-EVIDENCE.md; never infer a capability a deployment lacks.
import type { ContractVersion } from "@/lib/evidence";

export interface VersionCapabilities {
  version: ContractVersion;
  label: string;
  summary: string;
  /** encrypted requested quantity committed per wallet */
  quantity: boolean;
  /** wallet cap enforced inside FHE at claim */
  walletCap: boolean;
  /** confidential linear vesting over the encrypted allocation */
  vesting: boolean;
}

export const VERSION_CAPABILITIES: Record<ContractVersion, VersionCapabilities> = {
  v1: {
    version: "v1",
    label: "v1",
    summary: "Price discovery: sealed bids, encrypted top-3 and leader indices, only b3 revealed. No quantity input, wallet cap or vesting.",
    quantity: false,
    walletCap: false,
    vesting: false,
  },
  v2: {
    version: "v2",
    label: "v2",
    summary: "Adds an encrypted requested quantity and a wallet cap applied inside FHE at claim. No vesting.",
    quantity: true,
    walletCap: true,
    vesting: false,
  },
  v3: {
    version: "v3",
    label: "v3",
    summary: "Adds confidential linear vesting over the encrypted allocation with repeatable private claims. No delivery token in this MVP.",
    quantity: true,
    walletCap: true,
    vesting: true,
  },
};

export const capsFor = (version?: ContractVersion): VersionCapabilities | undefined =>
  version ? VERSION_CAPABILITIES[version] : undefined;
