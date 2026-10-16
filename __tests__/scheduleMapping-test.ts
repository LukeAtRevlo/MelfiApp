import type { ApiSchedule } from "@/api/schedule";
import {
  daysFromApi,
  daysToApi,
  needsPlace,
  normaliseApiDays,
  overrideFromApi,
  overrideToApi,
  settingsFromApi,
  settingsToApi,
} from "@/lib/scheduleMapping";

const week = [
  [
    { start: 540, end: 720 },
    { start: 780, end: 1020 },
  ],
  [],
  [],
  [],
  [{ start: 540, end: 780 }],
  [],
  [],
];

describe("schedule mapping", () => {
  it("round-trips the week through the backend's shape", () => {
    const api = daysToApi(week, ["b", "a"]);
    expect(api.MONDAY).toEqual([
      { startTime: "09:00", endTime: "12:00", locationIds: ["a", "b"] },
      { startTime: "13:00", endTime: "17:00", locationIds: ["a", "b"] },
    ]);
    expect(api.SUNDAY).toEqual([]);
    expect(daysFromApi({ id: "x", slots: api } as ApiSchedule)).toEqual(week);
  });

  it("matches the backend's copy despite its 'H:mm' times and unsorted places", () => {
    const empty = daysToApi(
      week.map(() => []),
      [],
    );
    const fromServer = {
      id: "x",
      slots: {
        ...empty,
        MONDAY: [
          { startTime: "9:00", endTime: "12:00", locationIds: ["b", "a"] },
          { startTime: "13:00", endTime: "17:00", locationIds: ["a", "b"] },
        ],
        FRIDAY: [{ startTime: "9:00", endTime: "13:00", locationIds: ["a", "b"] }],
      },
    } as ApiSchedule;
    expect(JSON.stringify(normaliseApiDays(fromServer))).toEqual(JSON.stringify(daysToApi(week, ["a", "b"])));
  });

  it("turns a day off into an unavailable override, and back", () => {
    expect(overrideToApi("2030-01-07", [], ["a"])).toEqual({ date: "2030-01-07", unavailable: true });
    expect(overrideFromApi({ id: "o", date: "2030-01-07", unavailable: true, reason: null, slots: [] })).toEqual([]);
  });

  it("knows when hours are waiting on a place", () => {
    expect(needsPlace(week, [])).toBe(true);
    expect(needsPlace(week, ["a"])).toBe(false);
    expect(needsPlace([[], []], [])).toBe(false);
  });
});

describe("schedule settings", () => {
  const server = {
    id: "x",
    timeZone: "Europe/London",
    bufferMinutes: 10,
    dailySessionLimit: null,
    cancellationNoticeHours: 48,
    minimumNoticeHours: 4,
  } as ApiSchedule;

  it("reads minimum notice, and plans with a limit when the server has none", () => {
    expect(settingsFromApi(server, 4)).toEqual({
      timeZone: "Europe/London",
      bufferMinutes: 10,
      dailyCapacity: 4,
      cancellationHours: 48,
      minimumNoticeHours: 4,
    });
  });

  it("uses 24 hours' notice when the server doesn't send it yet", () => {
    const { minimumNoticeHours: _, ...older } = server;
    expect(settingsFromApi(older as ApiSchedule, 4).minimumNoticeHours).toBe(24);
  });

  it("sends minimum notice back", () => {
    expect(settingsToApi(settingsFromApi(server, 5)).minimumNoticeHours).toBe(4);
  });
});
