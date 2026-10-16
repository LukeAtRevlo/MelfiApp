import { addDays, formatDuration, relativeDay, startOfWeek, toDateKey } from "@/lib/dates";

// Tuesday 6 October 2026, midday
const NOW = new Date(2026, 9, 6, 12, 0);

describe("dates", () => {
  it("says how far a day is from today", () => {
    expect(relativeDay("2026-10-06", NOW)).toBe("Today");
    expect(relativeDay("2026-10-07", NOW)).toBe("Tomorrow");
    expect(relativeDay("2026-10-05", NOW)).toBe("Yesterday");
    expect(relativeDay("2026-10-11", NOW)).toBe("In 5 days");
    expect(relativeDay("2026-10-03", NOW)).toBe("3 days ago");
    expect(relativeDay("2026-10-27", NOW)).toBe("In 3 weeks");
  });

  it("counts whole days across the clocks going back", () => {
    // 25 October 2026 is a 25-hour day in London
    expect(relativeDay("2026-10-26", new Date(2026, 9, 24, 12, 0))).toBe("In 2 days");
  });

  it("starts weeks on Monday", () => {
    expect(toDateKey(startOfWeek(NOW))).toBe("2026-10-05");
    // A Sunday belongs to the week that began the Monday before
    expect(toDateKey(startOfWeek(new Date(2026, 9, 11)))).toBe("2026-10-05");
    expect(toDateKey(addDays(startOfWeek(NOW), 7))).toBe("2026-10-12");
  });

  it("writes lengths for people", () => {
    expect(formatDuration(50)).toBe("50 min");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(90)).toBe("1h 30m");
  });
});
