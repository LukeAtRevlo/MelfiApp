import { defaultSchedule, type WeeklySchedule } from "@/data/schedule";
import { freeStartTimes } from "@/lib/availability";

// 2030-01-07 is a Monday; "now" is safely before it unless a test says otherwise
const MONDAY = "2030-01-07";
const BEFORE = new Date(2030, 0, 1, 9, 0);
const h = (hours: number, minutes = 0) => hours * 60 + minutes;

const weekWith = (monday: WeeklySchedule["days"][number], buffer = 15): WeeklySchedule => ({
  ...defaultSchedule,
  days: [monday, [], [], [], [], [], []],
  overrides: {},
  bufferMinutes: buffer,
});

describe("freeStartTimes", () => {
  it("offers every half hour where the whole session fits in the hours", () => {
    const schedule = weekWith([{ start: h(9), end: h(12) }]);
    expect(freeStartTimes(schedule, MONDAY, 50, [], BEFORE)).toEqual([h(9), h(9, 30), h(10), h(10, 30), h(11)]);
  });

  it("keeps the buffer clear on both sides of another session", () => {
    const schedule = weekWith([{ start: h(9), end: h(13) }], 15);
    const busy = [{ startsAt: "10:00", durationMinutes: 50 }];
    // 9:00 would end at 9:50, inside the buffer before 10:00; after 10:50 plus the buffer, 11:30 is the next half hour
    expect(freeStartTimes(schedule, MONDAY, 50, busy, BEFORE)).toEqual([h(11, 30), h(12)]);
  });

  it("treats other calendars' events as busy too", () => {
    const schedule = weekWith([{ start: h(9), end: h(11) }], 0);
    const busy = [{ startsAt: "09:30", endsAt: "10:00" }];
    expect(freeStartTimes(schedule, MONDAY, 30, busy, BEFORE)).toEqual([h(9), h(10), h(10, 30)]);
  });

  it("offers nothing on a day off or a date that has passed", () => {
    expect(freeStartTimes(weekWith([]), MONDAY, 50, [], BEFORE)).toEqual([]);
    const working = weekWith([{ start: h(9), end: h(17) }]);
    expect(freeStartTimes(working, MONDAY, 50, [], new Date(2030, 0, 8, 9, 0))).toEqual([]);
  });

  it("leaves out times already gone today", () => {
    const schedule = weekWith([{ start: h(9), end: h(12) }]);
    const lateMorning = new Date(2030, 0, 7, 10, 10);
    expect(freeStartTimes(schedule, MONDAY, 50, [], lateMorning)).toEqual([h(10, 30), h(11)]);
  });

  it("uses a one-off change instead of the usual weekday", () => {
    const schedule = {
      ...weekWith([{ start: h(9), end: h(17) }]),
      overrides: { [MONDAY]: [{ start: h(14), end: h(15) }] },
    };
    expect(freeStartTimes(schedule, MONDAY, 50, [], BEFORE)).toEqual([h(14)]);
  });
});
