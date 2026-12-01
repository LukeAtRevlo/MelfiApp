import { clockTime, describeNextUp, freeGaps } from "@/lib/dayGaps";

const h = (hh: number, mm = 0) => hh * 60 + mm;
const hours = [
  { start: h(9), end: h(12, 30) },
  { start: h(13), end: h(17) },
];
const sessions = [
  { startsAt: "09:00", durationMinutes: 50 },
  { startsAt: "10:00", durationMinutes: 50 },
  { startsAt: "14:00", durationMinutes: 50 },
];

describe("freeGaps", () => {
  it("finds free time in the hours that fits a session", () => {
    // 9:50-10:00 is too short; 10:50-12:30, 13:00-14:00 and 14:50-17:00 fit 50 minutes
    expect(freeGaps(hours, sessions, 50).map((g) => `${clockTime(g.start)}-${clockTime(g.end)}`)).toEqual([
      "10:50-12:30",
      "13:00-14:00",
      "14:50-17:00",
    ]);
  });

  it("only offers time from now on", () => {
    expect(freeGaps(hours, sessions, 50, h(15)).map((g) => `${clockTime(g.start)}-${clockTime(g.end)}`)).toEqual([
      "15:00-17:00",
    ]);
  });

  it("has nothing on a day off", () => {
    expect(freeGaps([], sessions, 50)).toEqual([]);
  });
});

describe("describeNextUp", () => {
  it("says how long until, with the first name only", () => {
    expect(describeNextUp("Priya Shah", "11:15", 50, h(10, 50))).toBe("Next up · Priya at 11:15, in 25 minutes");
    expect(describeNextUp("Priya Shah", "11:15", 50, h(10, 5))).toBe("Next up · Priya at 11:15, in 1 hour 10 minutes");
    expect(describeNextUp("Priya Shah", "11:15", 50, h(9, 15))).toBe("Next up · Priya at 11:15, in 2 hours");
    expect(describeNextUp("Priya Shah", "11:15", 50, h(11, 14))).toBe("Next up · Priya at 11:15, in 1 minute");
  });

  it("once it has started, says until when", () => {
    expect(describeNextUp("Priya Shah", "11:15", 50, h(11, 20))).toBe("Now · Priya, until 12:05");
  });
});
