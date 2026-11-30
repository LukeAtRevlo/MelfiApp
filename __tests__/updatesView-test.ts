import type { ApiNeedsYouItem, ApiRecentItem } from "@/api/insights";
import {
  buildUpdates,
  countUpdates,
  describeUpdatesCard,
  filterUpdates,
  groupUpdates,
} from "@/lib/updatesView";
import type { AppNotification } from "@/state/notifications";

const needs = (id: string, start: string): ApiNeedsYouItem => ({
  id: `DAY_OFF:${id}`,
  type: "DAY_OFF",
  sessionId: id,
  clientId: "c1",
  startDateTime: start,
  endDateTime: start,
});

const recent = (type: ApiRecentItem["type"], at: string, id: string): ApiRecentItem => ({
  type,
  at,
  clientId: "c1",
  sessionId: type === "LINK_ENDED_UNUSED" ? null : id,
  bookingLinkId: id,
});

const overLimit: AppNotification = {
  id: "over-limit:2026-12-08:6",
  kind: "over-limit",
  title: "Tuesday 8 December is busier than usual",
  body: "6 sessions",
  date: "2026-12-08",
};

const server = {
  timeZone: "Europe/London",
  needsYou: [needs("s2", "2026-12-05T10:00:00Z"), needs("s1", "2026-12-02T10:00:00Z")],
  recent: [
    recent("LINK_ENDED_UNUSED", "2026-11-27T10:00:00Z", "l1"),
    recent("REMINDER_SENT", "2026-11-30T09:00:00Z", "s9"),
    recent("BOOKED_VIA_LINK", "2026-11-30T08:00:00Z", "s3"),
    recent("BOOKED_VIA_LINK", "2026-11-29T18:00:00Z", "s4"),
  ],
};

// Monday 30 November 2026, midday in London
const now = new Date(2026, 10, 30, 12, 0);

describe("buildUpdates", () => {
  it("puts what needs you first (soonest first, then the phone's), then the news newest first, without reminders", () => {
    const keys = buildUpdates(server, [overLimit]).map((e) => e.key);
    expect(keys).toEqual([
      "needs:DAY_OFF:s1",
      "needs:DAY_OFF:s2",
      "phone:over-limit:2026-12-08:6",
      "BOOKED_VIA_LINK:s3",
      "BOOKED_VIA_LINK:s4",
      "LINK_ENDED_UNUSED:l1",
    ]);
  });

  it("leaves out dismissed items", () => {
    const keys = buildUpdates(server, [], new Set(["DAY_OFF:s1"])).map((e) => e.key);
    expect(keys).not.toContain("needs:DAY_OFF:s1");
    expect(keys).toContain("needs:DAY_OFF:s2");
  });

  it("is empty before anything has loaded", () => {
    expect(buildUpdates(undefined, [])).toEqual([]);
  });
});

describe("filterUpdates and groupUpdates", () => {
  const all = buildUpdates(server, [overLimit]);

  it("filters by kind", () => {
    expect(filterUpdates(all, "needs-you")).toHaveLength(3);
    expect(filterUpdates(all, "bookings").map((e) => e.key)).toEqual(["BOOKED_VIA_LINK:s3", "BOOKED_VIA_LINK:s4"]);
    expect(filterUpdates(all, "links").map((e) => e.key)).toEqual(["LINK_ENDED_UNUSED:l1"]);
  });

  it("groups into Needs you, Today, Yesterday and Earlier, leaving out empty ones", () => {
    const sections = groupUpdates(all, now);
    expect(sections.map((s) => [s.label, s.entries.length])).toEqual([
      ["Needs you", 3],
      ["Today", 1],
      ["Yesterday", 1],
      ["Earlier", 1],
    ]);
    expect(groupUpdates(filterUpdates(all, "links"), now).map((s) => s.label)).toEqual(["Earlier"]);
  });
});

describe("countUpdates and describeUpdatesCard", () => {
  const all = buildUpdates(server, [overLimit]);

  it("counts unseen updates and what needs you", () => {
    expect(countUpdates(all, new Set())).toEqual({ unread: 6, needsYou: 3 });
    expect(countUpdates(all, new Set(all.map((e) => e.key)))).toEqual({ unread: 0, needsYou: 3 });
  });

  it("words the card, and hides it when there's nothing", () => {
    expect(describeUpdatesCard({ unread: 12, needsYou: 2 })).toEqual({ title: "12 updates", pill: "2 need you" });
    expect(describeUpdatesCard({ unread: 1, needsYou: 1 })).toEqual({ title: "1 update", pill: "1 needs you" });
    expect(describeUpdatesCard({ unread: 3, needsYou: 0 })).toEqual({ title: "3 updates", pill: null });
    expect(describeUpdatesCard({ unread: 0, needsYou: 2 })).toEqual({ title: "Nothing new", pill: "2 need you" });
    expect(describeUpdatesCard({ unread: 0, needsYou: 0 })).toBeNull();
  });
});
