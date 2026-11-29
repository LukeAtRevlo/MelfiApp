import type { ApiSession } from "@/api/sessions";
import { describePastDate, pastSessionFromApi } from "@/lib/clientHistory";

// Runs in Europe/London (see jest.global-setup.js)
const room = { id: "p", name: "Brighton studio", kind: "in-person" as const, address: "4 Queen's Road" };
const online = { id: "o", name: "Zoom", kind: "remote" as const };

const session = (status: ApiSession["status"], start = "2026-07-01T09:00:00Z", end = "2026-07-01T09:50:00Z"): ApiSession => ({
  id: "s",
  clientId: "c",
  locationId: "p",
  sessionTypeId: null,
  startDateTime: start,
  endDateTime: end,
  status,
  reminderSentAt: null,
  reminderDueAt: null,
});

describe("a client's previous sessions", () => {
  it("shows local time and length (summer time here)", () => {
    const past = pastSessionFromApi(session("BOOKED"), room);
    expect(past).toMatchObject({ date: "2026-07-01", startsAt: "10:00", durationMinutes: 50, where: "Brighton studio" });
  });

  it("counts a past booked or completed session as attended, and keeps the ones that didn't happen", () => {
    expect(pastSessionFromApi(session("BOOKED"), room).outcome).toBe("attended");
    expect(pastSessionFromApi(session("COMPLETED"), room).outcome).toBe("attended");
    expect(pastSessionFromApi(session("CANCELLED"), room).outcome).toBe("cancelled");
    expect(pastSessionFromApi(session("NO_SHOW"), room).outcome).toBe("no-show");
  });

  it("names online and removed places plainly", () => {
    expect(pastSessionFromApi(session("BOOKED"), online).where).toBe("Online");
    expect(pastSessionFromApi(session("BOOKED"), undefined).where).toBe("A removed place");
  });

  it("adds the year only for other years", () => {
    const now = new Date(2026, 10, 29);
    expect(describePastDate("2026-11-18", now)).toBe("Wed 18 Nov");
    expect(describePastDate("2025-11-18", now)).toBe("Tue 18 Nov 2025");
  });
});
