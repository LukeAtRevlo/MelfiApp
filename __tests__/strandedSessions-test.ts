import { withDateSlots, withDaySlots, type WeeklySchedule } from "@/data/schedule";
import type { Session } from "@/data/sessions";
import { describeStranded, strandedSessions } from "@/lib/strandedSessions";

const NINE_TO_FIVE = [{ start: 9 * 60, end: 17 * 60 }];

// Monday to Friday 9 to 5. Only the fields the check reads matter here
const schedule = {
  days: [NINE_TO_FIVE, NINE_TO_FIVE, NINE_TO_FIVE, NINE_TO_FIVE, NINE_TO_FIVE, [], []],
  overrides: {},
} as unknown as WeeklySchedule;

const session = (id: string, date: string, startsAt: string, status: Session["status"] = "upcoming") =>
  ({ id, date, startsAt, durationMinutes: 50, status, clientName: `Client ${id}` }) as Session;

// Thursday 3 and Friday 4 December 2026
const sessions = [
  session("a", "2026-12-04", "16:00"),
  session("b", "2026-12-03", "10:00"),
  session("c", "2026-12-03", "15:00"),
  session("d", "2026-12-03", "15:30", "completed"),
];

describe("strandedSessions", () => {
  it("finds sessions that fit now but not after the change, soonest first", () => {
    // Thursdays now finish at 3pm: the 3pm session no longer fits, the 10am one still does
    const after = withDaySlots(schedule, 3, [{ start: 9 * 60, end: 15 * 60 }]);
    expect(strandedSessions(sessions, schedule, after).map((s) => s.id)).toEqual(["c"]);
  });

  it("covers a date taken off, and leaves out sessions that are over", () => {
    const after = withDateSlots(schedule, "2026-12-03", []);
    expect(strandedSessions(sessions, schedule, after).map((s) => s.id)).toEqual(["b", "c"]);
  });

  it("ignores sessions that were already outside the hours", () => {
    const evening = [session("e", "2026-12-03", "18:00")];
    const after = withDaySlots(schedule, 3, []);
    expect(strandedSessions(evening, schedule, after)).toEqual([]);
  });

  it("finds nothing when the hours still fit", () => {
    const after = withDaySlots(schedule, 4, [{ start: 8 * 60, end: 18 * 60 }]);
    expect(strandedSessions(sessions, schedule, after)).toEqual([]);
  });

  it("words the warning", () => {
    expect(describeStranded(1)).toBe("1 booked session falls outside your new hours");
    expect(describeStranded(2)).toBe("2 booked sessions fall outside your new hours");
  });
});
