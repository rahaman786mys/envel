// Pure formatting helpers. No floating point for money: integer/string math only.
// Every function is unit-tested in app/tests/format.test.ts.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Split a raw base-unit amount into whole and fraction strings (exact, no float). */
export function splitUnits(raw: bigint | string, decimals = 6): { whole: string; frac: string; negative: boolean } {
  let s = typeof raw === "bigint" ? raw.toString() : raw.trim();
  let negative = false;
  if (s.startsWith("-")) {
    negative = true;
    s = s.slice(1);
  }
  if (!/^\d+$/.test(s)) s = "0";
  s = s.padStart(decimals + 1, "0");
  return { whole: s.slice(0, s.length - decimals), frac: s.slice(s.length - decimals), negative };
}

/** Human token amount with fixed display decimals, e.g. 7100000 -> "7.10". */
export function formatTokenAmount(raw: bigint | string | undefined, decimals = 6, display = 2): string {
  if (raw === undefined) return "…";
  const { whole, frac, negative } = splitUnits(raw, decimals);
  const shown = frac.slice(0, display).padEnd(display, "0");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}${display > 0 ? "." + shown : ""}`;
}

/** Full precision, e.g. "7.100000". */
export function formatTokenExact(raw: bigint | string | undefined, decimals = 6): string {
  if (raw === undefined) return "…";
  return formatTokenAmount(raw, decimals, decimals);
}

/** Parse a user amount ("7.1") into base units, or null if invalid. */
export function parseTokenAmount(input: string, decimals = 6): bigint | null {
  const s = input.trim();
  if (!/^\d*(\.\d{0,6})?$/.test(s) || s === "" || s === ".") return null;
  const [i, f = ""] = s.split(".");
  return BigInt(i || "0") * BigInt(10) ** BigInt(decimals) + BigInt((f + "0".repeat(decimals)).slice(0, decimals));
}

/** "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39" -> "0x9F6b…1ca39". */
export function shortAddress(address?: string, lead = 6, tail = 5): string {
  if (!address) return "—";
  if (address.length <= lead + tail + 1) return address;
  return `${address.slice(0, lead)}…${address.slice(-tail)}`;
}

/** "0xa4738733e387…" -> "0xa4738733…5a81d". */
export function shortHash(hash?: string, lead = 10, tail = 6): string {
  if (!hash) return "—";
  if (hash.length <= lead + tail + 1) return hash;
  return `${hash.slice(0, lead)}…${hash.slice(-tail)}`;
}

/** 1800273600 -> "18 Jan 2027, 12:00 UTC". */
export function formatUtcDate(unixSeconds?: number | bigint): string {
  if (unixSeconds === undefined) return "UNKNOWN";
  const d = new Date(Number(unixSeconds) * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hh}:${mm} UTC`;
}

/** "600s" / "30 days" / "2 min" -> seconds, or undefined when unparseable. */
export function parseDurationSeconds(text?: string): number | undefined {
  if (!text) return undefined;
  const m = /^(\d+)\s*(s|sec|secs|seconds?|m|min|mins|minutes?|h|hour|hours?|d|day|days?)?$/i.exec(text.trim());
  if (!m) return undefined;
  const n = Number(m[1]);
  const unit = (m[2] || "s").toLowerCase();
  if (unit.startsWith("d")) return n * 86400;
  if (unit.startsWith("h")) return n * 3600;
  if (unit.startsWith("m")) return n * 60;
  return n;
}

/** 2592000 -> "30 days". */
export function formatDuration(seconds?: number | bigint): string {
  if (seconds === undefined) return "UNKNOWN";
  const s = Number(seconds);
  if (!Number.isFinite(s) || s < 0) return "UNKNOWN";
  if (s === 0) return "0 s";
  if (s % 86400 === 0) return `${s / 86400} ${s / 86400 === 1 ? "day" : "days"}`;
  if (s % 3600 === 0) return `${s / 3600} h`;
  if (s % 60 === 0) return `${s / 60} min`;
  return `${s} s`;
}

/** Full unit words for schedule display: 600 -> "10 minutes", 2592000 -> "30 days". */
export function formatDurationWords(seconds?: number): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return "Not available";
  const unit = (n: number, name: string) => `${n} ${name}${n === 1 ? "" : "s"}`;
  if (seconds % 86400 === 0) return unit(seconds / 86400, "day");
  if (seconds % 3600 === 0) return unit(seconds / 3600, "hour");
  if (seconds % 60 === 0) return unit(seconds / 60, "minute");
  return unit(seconds, "second");
}

/** Adjective form for a cliff: 120 -> "2-minute", 86400 -> "1-day". */
function durationAdjective(seconds: number): string {
  const unit = (n: number, name: string) => `${n}-${name}`;
  if (seconds % 86400 === 0) return unit(seconds / 86400, "day");
  if (seconds % 3600 === 0) return unit(seconds / 3600, "hour");
  if (seconds % 60 === 0) return unit(seconds / 60, "minute");
  return unit(seconds, "second");
}

/**
 * Cliff/schedule display for vesting UI: "No cliff · 30 days" or
 * "2-minute cliff · 10 minutes". Keeps formatDuration's low-level "0 s" contract intact.
 */
export function formatSchedule(cliff?: number | bigint, duration?: number | bigint): string {
  const c = cliff === undefined ? undefined : Number(cliff);
  const d = duration === undefined ? undefined : Number(duration);
  const cliffPart = c === undefined || !Number.isFinite(c) || c < 0
    ? "Cliff not available"
    : formatCliff(c);
  const durPart = d === undefined || !Number.isFinite(d) || d < 0 ? "duration not available" : formatDurationWords(d);
  return `${cliffPart} · ${durPart}`;
}

/** Cliff label alone: "No cliff" for zero, else "2-minute cliff". */
export function formatCliff(cliff?: number | bigint): string {
  const c = cliff === undefined ? undefined : Number(cliff);
  if (c === undefined || !Number.isFinite(c) || c < 0) return "Cliff not available";
  return c === 0 ? "No cliff" : `${durationAdjective(c)} cliff`;
}

/** Remaining seconds -> "29d 18h 22m". */export function formatCountdown(seconds?: number): string {
  if (seconds === undefined) return "…";
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

/** Gas used as a grouped integer string. */
export function formatGas(gas?: bigint | string): string {
  if (gas === undefined) return "…";
  return gas.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export interface FieldValidation {
  ok: boolean;
  value?: bigint;
  error?: string;
}

/** Validate a requested quantity typed by the user (never silently substitutes a default). */
export function validateQuantity(input: string, decimals = 0, max?: bigint): FieldValidation {
  const s = (input ?? "").trim();
  if (s === "") return { ok: false, error: "Enter a requested quantity." };
  if (s.startsWith("-")) return { ok: false, error: "Quantity cannot be negative." };
  if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, error: "Enter a whole number." };
  if (decimals === 0 && s.includes(".")) return { ok: false, error: "Quantity must be a whole number of tokens." };
  const value = parseTokenAmount(s, decimals);
  if (value === null) return { ok: false, error: "Invalid quantity." };
  if (value === 0n) return { ok: false, error: "Quantity must be greater than zero." };
  if (max !== undefined && value > max) return { ok: false, error: `Quantity exceeds the supported maximum (${max.toString()}).` };
  return { ok: true, value };
}

/** Validate a bid price typed by the user. */
export function validateBid(input: string, decimals = 6, reserve?: bigint): FieldValidation {
  const s = (input ?? "").trim();
  if (s === "") return { ok: false, error: "Enter a bid amount." };
  if (s.startsWith("-")) return { ok: false, error: "Bid cannot be negative." };
  const value = parseTokenAmount(s, decimals);
  if (value === null) return { ok: false, error: `Enter a valid amount with at most ${decimals} decimals.` };
  if (value === 0n) return { ok: false, error: "Bid must be greater than zero." };
  if (reserve !== undefined && value < reserve) return { ok: false, error: "Bid is below the reserve and can never win (it would be fully refunded)." };
  return { ok: true, value };
}
