import type { ApiNeedsYouItem } from "@/api/insights";
import { busyDaysAhead, describeNeedsYou, hoursNumber, mergeNeedsYou, periodRange } from "@/lib/insightsView";
import type { AppNotification } from "@/state/notifications";

describe("busy days ahead", () => {
  const on = (date: string, count: number) => Array.from({ length: count }, () => ({ date }));
  const sessions = [...on("2026-12-09", 7), ...on("2026-12-01", 5), ...on("2026-12-03", 4), ...on("2026-11-30", 9), ...on("2026-12-20", 8)];

  it("lists days over the limit in the next two weeks, soonest first", () => {
    expect(busyDaysAhead(sessions, 4, "2026-12-01")).toEqual([
      { date: "2026-12-01", count: 5 },
      { date: "2026-12-09", count: 7 },
    ]);
  });

  it("has none without a limit", () => {
    expect(busyDaysAhead(sessions, null, "2026-12-01")).toEqual([]);
  });
});

// Runs in Europe/London (see jest.global-setup.js)

describe("insight periods", () => {
  it("a week runs Monday to Sunday", () => {
    // Wednesday 26 November 2026
    expect(periodRange("week", new Date(2026, 10, 26))).toEqual({
      from: "2026-11-23",
      to: "2026-11-29",
      label: "This week · 23–29 November",
    });
  });

  it("names both months when a week crosses into the next", () => {
    expect(periodRange("week", new Date(2026, 11, 2)).label).toBe("This week · 30 November–6 December");
  });

  it("a month runs from the 1st to its last day, leap years included", () => {
    expect(periodRange("month", new Date(2028, 1, 10))).toEqual({
      from: "2028-02-01",
      to: "2028-02-29",
      label: "This month · February",
    });
  });
});

const item = (id: string, start: string): ApiNeedsYouItem => ({
  id,
  type: "DAY_OFF",
  sessionId: `s-${id}`,
  clientId: "c1",
  startDateTime: start,
  endDateTime: start,
});

const notification: AppNotification = { id: "payment", kind: "payment", title: "Payment", body: "Please update it." };

describe("needs you", () => {
  it("lists the server's items soonest first, then the phone's", () => {
    const merged = mergeNeedsYou([item("b", "2026-12-03T10:00:00Z"), item("a", "2026-12-01T10:00:00Z")], [notification]);
    expect(merged.map((e) => e.key)).toEqual(["server:a", "server:b", "phone:payment"]);
  });

  it("leaves out items already dismissed", () => {
    const merged = mergeNeedsYou([item("a", "2026-12-01T10:00:00Z")], [], new Set(["a"]));
    expect(merged).toEqual([]);
  });

  it("sums them up for Today without client names, each kind once", () => {
    const two = mergeNeedsYou([item("a", "2026-12-01T10:00:00Z"), item("b", "2026-12-02T10:00:00Z")], [notification]);
    expect(describeNeedsYou(two)).toBe("A session on your day off and a payment problem");

    const trial: AppNotification = { id: "trial", kind: "trial", title: "Trial", body: "" };
    const busy: AppNotification = { id: "busy", kind: "over-limit", title: "Busy", body: "" };
    const four = mergeNeedsYou([item("a", "2026-12-01T10:00:00Z")], [notification, trial, busy]);
    expect(describeNeedsYou(four)).toBe("A session on your day off, a payment problem and 2 more");
    expect(describeNeedsYou([])).toBe("");
  });
});

describe("hours", () => {
  it("drops a needless .0 but keeps a half", () => {
    expect(hoursNumber(13)).toBe("13");
    expect(hoursNumber(2.5)).toBe("2.5");
  });
});
