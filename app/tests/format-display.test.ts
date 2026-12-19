import { describe, expect, it } from "vitest";
import {
  formatCliff,
  formatDuration,
  formatDurationWords,
  formatSchedule,
  formatTokenAmount,
} from "@/lib/format";

describe("schedule display formatting", () => {
  it("renders zero cliff as 'No cliff', not '0 s cliff'", () => {
    expect(formatCliff(0)).toBe("No cliff");
    expect(formatSchedule(0, 2_592_000)).toBe("No cliff · 30 days");
    expect(formatSchedule(0, 2_592_000)).not.toContain("0 s");
    expect(formatSchedule(0, 2_592_000)).not.toContain("duration");
  });

  it("renders the flagship vesting schedule", () => {
    expect(formatSchedule(120, 600)).toBe("2-minute cliff · 10 minutes");
  });

  it("uses singular units correctly", () => {
    expect(formatCliff(86_400)).toBe("1-day cliff");
    expect(formatDurationWords(1)).toBe("1 second");
    expect(formatDurationWords(3_600)).toBe("1 hour");
    expect(formatDurationWords(86_400)).toBe("1 day");
  });

  it("marks unavailable schedules explicitly instead of inventing values", () => {
    expect(formatSchedule(undefined, undefined)).toBe("Cliff not available · duration not available");
    expect(formatCliff(undefined)).toBe("Cliff not available");
    expect(formatDurationWords(undefined)).toBe("Not available");
  });

  it("keeps the low-level formatDuration contract intact", () => {
    expect(formatDuration(0)).toBe("0 s");
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(2_592_000)).toBe("30 days");
  });

  it("shows two decimals for prices", () => {
    expect(formatTokenAmount(1_000_000n, 6, 2)).toBe("1.00");
    expect(formatTokenAmount(5_000_000n, 6, 2)).toBe("5.00");
    expect(formatTokenAmount(7_100_000n, 6, 2)).toBe("7.10");
  });
});
