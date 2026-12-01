import type { ApiNeedsYouItem, ApiRecentItem } from "@/api/insights";
import { buildUpdates, countUpdates, describeUpdatesCard, groupUpdates } from "@/lib/updatesView";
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

const overLimit = (date: string, count: number): AppNotification => ({
  id: `over-limit:${date}:${count}`,
  kind: "over-limit",
  title: `${date} is busier than usual`,
  body: `${count} sessions`,
  date,
});

const trial: AppNotification = { id: "trial:2026-12-04", kind: "trial", title: "Your free trial ends soon", body: "" };

const server = {
  timeZone: "Europe/London",
  needsYou: [needs("s2", "2026-12-05T10:00:00Z"), needs("s1", "2026-12-02T10:00:00Z")],
  recent: [
    recent("LINK_ENDED_UNUSED", "2026-11-27T10:00:00Z", "l1"),
    recent("REMINDER_SENT", "2026-11-30T09:00:00Z", "s9"),
    recent("BOOKED_VIA_LINK", "2026-11-30T08:00:00Z", "s3"),
  ],
};

const phone = [overLimit("2026-12-09", 7), trial, overLimit("2026-12-08", 6)];

describe("buildUpdates", () => {
  it("keeps decisions in Needs you, and makes busy days news, soonest first, before what happened", () => {
    expect(buildUpdates(server, phone).map((e) => e.key)).toEqual([
      "needs:DAY_OFF:s1",
      "needs:DAY_OFF:s2",
      "phone:trial:2026-12-04",
      "busy:over-limit:2026-12-08:6",
      "busy:over-limit:2026-12-09:7",
      "BOOKED_VIA_LINK:s3",
      "LINK_ENDED_UNUSED:l1",
    ]);
  });

  it("leaves out dismissed items and reminders", () => {
    const keys = buildUpdates(server, [], new Set(["DAY_OFF:s1"])).map((e) => e.key);
    expect(keys).not.toContain("needs:DAY_OFF:s1");
    expect(keys).toContain("needs:DAY_OFF:s2");
    expect(keys.some((k) => k.startsWith("REMINDER_SENT"))).toBe(false);
  });

  it("is empty before anything has loaded", () => {
    expect(buildUpdates(undefined, [])).toEqual([]);
  });
});

describe("groupUpdates", () => {
  it("has Needs you and Recently, leaving out an empty one", () => {
    const all = buildUpdates(server, phone);
    expect(groupUpdates(all).map((s) => [s.label, s.entries.length])).toEqual([
      ["Needs you", 3],
      ["Recently", 4],
    ]);
    expect(groupUpdates(buildUpdates(undefined, [overLimit("2026-12-08", 6)])).map((s) => s.label)).toEqual(["Recently"]);
  });
});

describe("countUpdates and describeUpdatesCard", () => {
  it("counts unseen updates, and only decisions as needing you", () => {
    const all = buildUpdates(server, phone);
    expect(countUpdates(all, new Set())).toEqual({ unread: 7, needsYou: 3 });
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
