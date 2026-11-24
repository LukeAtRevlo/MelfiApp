import type { ApiSession } from "@/api/sessions";
import { newSessionToApi, sessionFromApi } from "@/lib/sessionMapping";

// Runs in Europe/London (see jest.global-setup.js): GMT in winter, BST (UTC+1) in summer
const place = { id: "p", name: "Clinic", kind: "in-person" as const, address: "1 High St" };
const LONG_AGO = new Date(2020, 0, 1);

const session = (start: string, end: string, status: ApiSession["status"] = "BOOKED"): ApiSession => ({
  id: "s",
  clientId: "c",
  locationId: "p",
  sessionTypeId: "t",
  startDateTime: start,
  endDateTime: end,
  status,
  reminderSentAt: null,
  reminderDueAt: null,
});

describe("session times", () => {
  it("runs in UK time, so these checks mean something on any machine", () => {
    expect(new Date(2026, 6, 1).getTimezoneOffset()).toBe(-60); // BST
    expect(new Date(2026, 11, 1).getTimezoneOffset()).toBe(0); // GMT
  });

  it("sends 10:00 UK time as the right moment in summer and in winter", () => {
    const booking = { clientId: "c", placeId: "p", startMinutes: 600, durationMinutes: 50 };
    expect(newSessionToApi({ ...booking, date: "2026-07-01" })).toMatchObject({
      startDateTime: "2026-07-01T09:00:00.000Z",
      endDateTime: "2026-07-01T09:50:00.000Z",
    });
    expect(newSessionToApi({ ...booking, date: "2026-12-01" })).toMatchObject({
      startDateTime: "2026-12-01T10:00:00.000Z",
      endDateTime: "2026-12-01T10:50:00.000Z",
    });
  });

  it("sends the session type when there is one", () => {
    const booking = { clientId: "c", placeId: "p", date: "2026-07-01", startMinutes: 600, durationMinutes: 50 };
    expect(newSessionToApi({ ...booking, sessionTypeId: "t" }).sessionTypeId).toBe("t");
    expect(newSessionToApi(booking)).not.toHaveProperty("sessionTypeId");
  });

  it("shows UTC sessions in UK time, including on the days the clocks change", () => {
    // The clocks go forward on 29 March 2026 and back on 25 October 2026
    expect(sessionFromApi(session("2026-03-29T09:00:00Z", "2026-03-29T09:50:00Z"), "Alex", place, LONG_AGO)).toMatchObject({
      date: "2026-03-29",
      startsAt: "10:00",
      durationMinutes: 50,
    });
    expect(sessionFromApi(session("2026-10-25T10:00:00Z", "2026-10-25T10:50:00Z"), "Alex", place, LONG_AGO)).toMatchObject({
      date: "2026-10-25",
      startsAt: "10:00",
    });
  });

  it("puts a late-evening UTC session on the right UK day", () => {
    // 23:30 UTC in summer is 00:30 the next day in London
    expect(sessionFromApi(session("2026-07-01T23:30:00Z", "2026-07-02T00:20:00Z"), "Alex", place, LONG_AGO)).toMatchObject({
      date: "2026-07-02",
      startsAt: "00:30",
    });
  });

  it("leaves cancelled sessions out, and marks did-not-attend", () => {
    const cancelled = session("2026-07-01T09:00:00Z", "2026-07-01T09:50:00Z", "CANCELLED");
    const noShow = session("2026-07-01T09:00:00Z", "2026-07-01T09:50:00Z", "NO_SHOW");
    expect(sessionFromApi(cancelled, "Alex", place)).toBeUndefined();
    expect(sessionFromApi(noShow, "Alex", place)?.status).toBe("no-show");
  });

  it("counts a booked session as completed once it has ended", () => {
    const booked = session("2026-07-01T09:00:00Z", "2026-07-01T09:50:00Z");
    expect(sessionFromApi(booked, "Alex", place, new Date("2026-07-01T10:00:00Z"))?.status).toBe("completed");
    expect(sessionFromApi(booked, "Alex", place, new Date("2026-07-01T08:00:00Z"))?.status).toBe("upcoming");
  });

  it("names a removed place gently", () => {
    const booked = session("2026-07-01T09:00:00Z", "2026-07-01T09:50:00Z");
    expect(sessionFromApi(booked, "Alex", undefined, LONG_AGO)?.location).toEqual({
      kind: "in-person",
      place: "A removed place",
    });
  });
});
