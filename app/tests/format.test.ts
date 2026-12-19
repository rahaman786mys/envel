import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  formatDuration,
  formatGas,
  formatTokenAmount,
  formatTokenExact,
  formatUtcDate,
  parseTokenAmount,
  shortAddress,
  shortHash,
  splitUnits,
  validateBid,
  validateQuantity,
} from "@/lib/format";

describe("token amounts (exact, no float)", () => {
  it("formats 6-decimal base units with 2 decimals", () => {
    expect(formatTokenAmount("7100000")).toBe("7.10");
    expect(formatTokenAmount("6000000")).toBe("6.00");
    expect(formatTokenAmount("1000000")).toBe("1.00");
    expect(formatTokenAmount("0")).toBe("0.00");
    expect(formatTokenAmount("5")).toBe("0.00");
    expect(formatTokenAmount("123456789")).toBe("123.45");
  });

  it("never uses floating point", () => {
    // 0.1 + 0.2 style errors would show here with floats
    expect(formatTokenAmount("333333333333333333")).toBe("333,333,333,333.33");
  });

  it("supports bigint and huge values", () => {
    expect(formatTokenAmount(18446744073709551615n)).toBe("18,446,744,073,709.55");
  });

  it("keeps full precision on request", () => {
    expect(formatTokenExact("7100000")).toBe("7.100000");
  });

  it("splits exactly", () => {
    expect(splitUnits("1234567")).toEqual({ whole: "1", frac: "234567", negative: false });
    expect(splitUnits("-1000000")).toEqual({ whole: "1", frac: "000000", negative: true });
  });

  it("parses user input into base units", () => {
    expect(parseTokenAmount("7.1")).toBe(7100000n);
    expect(parseTokenAmount("7")).toBe(7000000n);
    expect(parseTokenAmount("0.000001")).toBe(1n);
    expect(parseTokenAmount("")).toBeNull();
    expect(parseTokenAmount("abc")).toBeNull();
    expect(parseTokenAmount("1.1234567")).toBeNull();
  });
});

describe("addresses, hashes, gas", () => {
  it("shortens addresses", () => {
    expect(shortAddress("0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39")).toBe("0x9F6b…1ca39");
    expect(shortAddress(undefined)).toBe("—");
  });
  it("shortens hashes", () => {
    expect(shortHash("0xa4738733e3878b037f2e5ed15964fe6f45d37c11ac1c656eff1e85825a4f33bd")).toBe("0xa4738733…4f33bd");
  });
  it("groups gas values", () => {
    expect(formatGas(1234567n)).toBe("1,234,567");
  });
});

describe("input validation", () => {
  it("rejects empty, zero, negative and malformed quantities", () => {
    expect(validateQuantity("").ok).toBe(false);
    expect(validateQuantity("0").ok).toBe(false);
    expect(validateQuantity("-5").ok).toBe(false);
    expect(validateQuantity("abc").ok).toBe(false);
    expect(validateQuantity("1.5").ok).toBe(false); // whole tokens only
  });
  it("accepts positive whole quantities and enforces the max", () => {
    expect(validateQuantity("10").value).toBe(10n);
    expect(validateQuantity("10", 0, 5n).ok).toBe(false);
    expect(validateQuantity("5", 0, 5n).ok).toBe(true);
  });
  it("validates bid amounts including reserve", () => {
    expect(validateBid("").ok).toBe(false);
    expect(validateBid("0").ok).toBe(false);
    expect(validateBid("1.1234567").ok).toBe(false);
    expect(validateBid("6.00").value).toBe(6000000n);
    expect(validateBid("4.99", 6, 5000000n).ok).toBe(false);
    expect(validateBid("5.00", 6, 5000000n).ok).toBe(true);
  });
});

describe("dates and durations", () => {
  it("formats UTC dates", () => {
    expect(formatUtcDate(1800273600)).toBe("18 Jan 2027, 12:00 UTC");
  });
  it("formats durations", () => {
    expect(formatDuration(2592000)).toBe("30 days");
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(120)).toBe("2 min");
    expect(formatDuration(90)).toBe("90 s");
    expect(formatDuration(0)).toBe("0 s");
    expect(formatDuration(undefined)).toBe("UNKNOWN");
  });
  it("formats countdowns", () => {
    expect(formatCountdown(29 * 86400 + 18 * 3600 + 22 * 60)).toBe("29d 18h 22m");
    expect(formatCountdown(90)).toBe("1m 30s");
    expect(formatCountdown(undefined)).toBe("…");
  });
});
