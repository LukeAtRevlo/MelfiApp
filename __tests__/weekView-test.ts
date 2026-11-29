import { defaultSchedule, type WeeklySchedule } from "@/data/schedule";
import type { Session } from "@/data/sessions";
import { fromDateKey, weekDays } from "@/lib/dates";
import { describeDaysOff, describeWeek, groupWeek } from "@/lib/weekView";

// Monday 16 to Sunday 22 November 2026
const WEEK = weekDays(fromDateKey("2026-11-18"));
const nineToFive = [{ start: 9 * 60, end: 17 * 60 }];
// Monday, Tuesday, Thursday and Friday working; Wednesday and the weekend off
const schedule: WeeklySchedule = {
  ...defaultSchedule,
  days: [nineToFive, nineToFive, [], nineToFive, nineToFive, [], []],
  overrides: {},
};

let n = 0;
const session = (date: string, startsAt: string): Session => ({
  id: `s${n++}`,
  clientId: "c",
  clientName: "Robin Baker",
  date,
  startsAt,
  durationMinutes: 50,
  location: { kind: "remote" },
  status: "upcoming",
  placeId: "p",
});

describe("the week view", () => {
  it("lists each day's sessions in time order, and folds neighbouring days off together", () => {
    const groups = groupWeek(WEEK, [session("2026-11-16", "14:00"), session("2026-11-16", "09:00")], schedule);
    expect(groups.map((g) => (g.kind === "off" ? g.dates : g.date))).toEqual([
      "2026-11-16",
      "2026-11-17",
      ["2026-11-18"],
      "2026-11-19",
      "2026-11-20",
      ["2026-11-21", "2026-11-22"],
    ]);
    const monday = groups[0];
    expect(monday.kind === "day" && monday.sessions.map((s) => s.startsAt)).toEqual(["09:00", "14:00"]);
  });

  it("still shows a day off that has a session on it", () => {
    const groups = groupWeek(WEEK, [session("2026-11-18", "10:00")], schedule);
    expect(groups[2]).toMatchObject({ kind: "day", date: "2026-11-18", working: false });
  });

  it("follows one-off changes: a usual working day made a day off", () => {
    const groups = groupWeek(WEEK, [], { ...schedule, overrides: { "2026-11-17": [] } });
    expect(groups[1]).toEqual({ kind: "off", dates: ["2026-11-17", "2026-11-18"] });
  });

  it("names runs of days off plainly", () => {
    expect(describeDaysOff(["2026-11-18"])).toBe("Wednesday 18");
    expect(describeDaysOff(["2026-11-21", "2026-11-22"])).toBe("Saturday 21 and Sunday 22");
    expect(describeDaysOff(["2026-11-20", "2026-11-21", "2026-11-22"])).toBe("Friday 20 to Sunday 22");
  });

  it("sums the week up: the fullest day, and the free days with the weekend together", () => {
    const groups = groupWeek(
      WEEK,
      [session("2026-11-19", "09:00"), session("2026-11-19", "10:00"), session("2026-11-16", "09:00")],
      schedule,
    );
    expect(describeWeek(groups)).toBe("Thursday is your fullest. Wednesday and the weekend are free.");
  });

  it("says nothing about the fullest day when there's a tie", () => {
    const groups = groupWeek(WEEK, [session("2026-11-16", "09:00"), session("2026-11-17", "09:00")], {
      ...schedule,
      days: [nineToFive, nineToFive, nineToFive, nineToFive, nineToFive, nineToFive, nineToFive],
    });
    expect(describeWeek(groups)).toBe("");
  });
});
