import type { ApiNeedsYouItem } from "@/api/insights";
import { hoursNumber, mergeNeedsYou, periodRange } from "@/lib/insightsView";
import type { AppNotification } from "@/state/notifications";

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
});

describe("hours", () => {
  it("drops a needless .0 but keeps a half", () => {
    expect(hoursNumber(13)).toBe("13");
    expect(hoursNumber(2.5)).toBe("2.5");
  });
});
