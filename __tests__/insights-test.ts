import { buildWeekFacts, getWeekInsight, type InsightInput, type InsightSession } from "@/lib/insights";

// Tuesday 6 October 2026, midday: the week runs Monday 5 to Sunday 11, and Monday has gone
const NOW = new Date(2026, 9, 6, 12, 0);
const MON = "2026-10-05";
const TUE = "2026-10-06";
const WED = "2026-10-07";
const THU = "2026-10-08";
const FRI = "2026-10-09";

/** A 50-minute (or `minutes`) session starting at "HH:mm" */
const at = (date: string, time: string, minutes = 50): InsightSession => {
  const [h, m] = time.split(":").map(Number);
  return { date, start: h * 60 + m, end: h * 60 + m + minutes };
};

const input = (sessions: InsightSession[], extra: Partial<InsightInput> = {}): InsightInput => ({
  now: NOW,
  sessions,
  pastWeeks: [],
  capacity: 4,
  bufferMinutes: 15,
  workingDays: 5,
  ...extra,
});

/** Three well-spaced sessions on a day: nothing to remark on */
const easyDay = (date: string) => [at(date, "09:00"), at(date, "11:00"), at(date, "15:00")];

describe("weekly insights", () => {
  it("suggests rest when nothing is booked", () => {
    expect(getWeekInsight(input([])).message).toMatch(/^Nothing booked this week/);
  });

  it("calls out a day over the limit first, whatever else is going on", () => {
    const thursday = ["09:00", "10:00", "11:00", "12:00", "13:00"].map((t) => at(THU, t));
    const insight = getWeekInsight(input([...thursday, at(FRI, "08:00"), at(FRI, "19:00")]));
    expect(insight.message).toBe(
      "Thursday has 5 sessions, one more than your daily limit. Could one move to Tuesday, which has room?",
    );
    expect(insight.action).toEqual({ label: "Look at Thursday", date: THU });
  });

  it("ignores days that have already happened", () => {
    const monday = ["09:00", "10:00", "11:00", "12:00", "13:00"].map((t) => at(MON, t));
    expect(getWeekInsight(input(monday)).message).not.toMatch(/Monday has 5 sessions/);
  });

  it("spots sessions back to back", () => {
    const insight = getWeekInsight(input([at(WED, "10:00"), at(WED, "10:55"), at(WED, "11:50")]));
    expect(insight.highlight).toBe("3 sessions back to back");
    expect(insight.message).toContain("10:00");
  });

  it("doesn't count a proper break as back to back", () => {
    const insight = getWeekInsight(input([at(WED, "10:00"), at(WED, "11:05"), at(WED, "12:10")]));
    expect(insight.highlight).not.toBe("3 sessions back to back");
  });

  it("notices a day with no lunch break", () => {
    const thursday = ["11:00", "12:00", "13:00", "14:00"].map((t) => at(THU, t));
    const insight = getWeekInsight(input(thursday, { bufferMinutes: 10 }));
    expect(insight.message).toBe("Thursday has no break around lunchtime. Could you keep half an hour free to eat?");
  });

  it("notices a long day, with the right article", () => {
    const insight = getWeekInsight(input([at(FRI, "08:00"), at(FRI, "18:00")]));
    expect(insight.message).toBe(
      "Friday runs from 08:00 to 18:50, an 11-hour day. Could the evening be a quiet one?",
    );
  });

  it("compares the week with the therapist's own usual week", () => {
    const sessions = [TUE, WED, THU, FRI].flatMap(easyDay).concat(at(TUE, "17:00"), at(WED, "17:00"));
    const insight = getWeekInsight(input(sessions, { pastWeeks: [10, 10, 10, undefined] }));
    expect(insight.message).toBe("A busier week than usual: 14 sessions, against your usual 10. Go gently with yourself.");
  });

  it("needs two earlier weeks before saying what's usual", () => {
    const sessions = [TUE, WED, THU, FRI].flatMap(easyDay);
    expect(buildWeekFacts(input(sessions, { pastWeeks: [5] })).usualWeek).toBeUndefined();
  });

  it("notices a run of busy weeks", () => {
    // 18 sessions (near 4 a day × 5 days) this week and the three before
    const fourADay = (date: string) => [...easyDay(date), at(date, "17:00")];
    const sessions = [TUE, WED, THU, FRI].flatMap(fourADay).concat(at(MON, "09:00"), at(MON, "11:00"));
    const insight = getWeekInsight(input(sessions, { pastWeeks: [18, 19, 20] }));
    expect(insight.highlight).toBe("fourth week in a row");
  });

  it("stops the run at a week that hasn't loaded", () => {
    const fourADay = (date: string) => [...easyDay(date), at(date, "17:00")];
    const sessions = [TUE, WED, THU, FRI].flatMap(fourADay).concat(at(MON, "09:00"), at(MON, "11:00"));
    expect(buildWeekFacts(input(sessions, { pastWeeks: [18, undefined, 20] })).busyWeeksInARow).toBe(2);
  });

  it("takes turns between insights that matter about as much", () => {
    // A day with no lunch break (60) and a long day (59): one each day, not the same every day
    const sessions = [...["11:00", "12:00", "13:00", "14:00"].map((t) => at(THU, t)), at(FRI, "08:00"), at(FRI, "18:00")];
    const tuesday = getWeekInsight(input(sessions, { bufferMinutes: 10 })).message;
    const wednesday = getWeekInsight(input(sessions, { bufferMinutes: 10, now: new Date(2026, 9, 7, 12, 0) })).message;
    expect(tuesday).not.toBe(wednesday);
    expect([tuesday, wednesday].some((m) => m.includes("lunchtime"))).toBe(true);
    expect([tuesday, wednesday].some((m) => m.includes("hour day"))).toBe(true);
  });

  it("says something kind about a calm week", () => {
    const insight = getWeekInsight(input([TUE, THU].flatMap(easyDay)));
    expect(insight.highlight).toBe("6 sessions");
  });
});
