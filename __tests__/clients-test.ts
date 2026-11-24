import type { ApiClientWithNext } from "@/api/clients";
import { clientFromApi, nextSessionFor } from "@/data/clients";
import type { Session } from "@/data/sessions";

// Runs in Europe/London (see jest.global-setup.js)
const record = (nextStart: string | null): ApiClientWithNext => ({
  id: "c1",
  firstName: "Alex",
  lastName: "Morgan",
  email: "alex@example.com",
  phone: null,
  nextSession: nextStart
    ? { id: "s9", startDateTime: nextStart, endDateTime: nextStart, sessionTypeId: null, locationId: "p" }
    : null,
});

const session = (date: string, startsAt: string, status: Session["status"] = "upcoming"): Session => ({
  id: `${date}-${startsAt}`,
  clientId: "c1",
  clientName: "Alex Morgan",
  date,
  startsAt,
  durationMinutes: 50,
  location: { kind: "remote" },
  status,
  placeId: "p",
});

describe("a client's next session", () => {
  it("reads the server's next session in local time", () => {
    // 09:00 UTC in June is 10:00 in London (BST)
    expect(clientFromApi(record("2026-06-10T09:00:00Z")).serverNext).toEqual({ date: "2026-06-10", startsAt: "10:00" });
    expect(clientFromApi(record(null)).serverNext).toBeUndefined();
  });

  it("prefers the diary's soonest upcoming session", () => {
    const client = clientFromApi(record("2026-12-01T09:00:00Z"));
    const sessions = [session("2026-11-26", "14:00"), session("2026-11-25", "09:00"), session("2026-11-20", "09:00", "completed")];
    expect(nextSessionFor(client, sessions, () => true)).toMatchObject({ date: "2026-11-25", startsAt: "09:00" });
  });

  it("uses the server's answer only for a week the diary hasn't loaded", () => {
    const client = clientFromApi(record("2027-03-01T10:00:00Z"));
    expect(nextSessionFor(client, [], () => false)).toEqual({ date: "2027-03-01", startsAt: "10:00" });
    // That week is loaded and holds nothing (e.g. it was just cancelled): trust the diary
    expect(nextSessionFor(client, [], () => true)).toBeUndefined();
  });
});
