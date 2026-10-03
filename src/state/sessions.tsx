import { useAuth } from "@clerk/expo";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { ApiError, useApi } from "@/api/client";
import { createSession, getSessions, type ApiSession } from "@/api/sessions";
import { getExternalEventsForWeek } from "@/data/externalEvents";
import type { Session } from "@/data/sessions";
import { freeStartTimes } from "@/lib/availability";
import { addDays, fromDateKey, startOfWeek, toDateKey } from "@/lib/dates";
import { deviceTimeZone, newSessionToApi, sessionFromApi } from "@/lib/sessionMapping";
import { usePersistedState } from "@/lib/storage";
import { useCalendars } from "@/state/calendars";
import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";

/**
 * Times offered to one client through a magic link. Only an id is in the link itself;
 * the booking page shows nothing personal until the client has entered a one-time code.
 * Kept on the phone until the backend has /booking-links.
 */
export type BookingLink = {
  id: string;
  clientId: string;
  sessionTypeIds: string[];
  placeIds: string[];
  /** Days on offer, "YYYY-MM-DD" */
  dates: string[];
  /** ISO timestamp */
  createdAt: string;
};

/** What's needed to book: a local date and time, a length (from the session type) and a place */
export type NewBooking = { clientId: string; placeId: string; date: string; startMinutes: number; durationMinutes: number };

export type WeekStatus = "loading" | "loaded" | "failed";

/** Sessions held in memory, tagged with the account they belong to; weeks record what's been loaded */
type Loaded = { owner?: string; byId: Record<string, ApiSession>; weeks: Record<string, WeekStatus> };

const empty: Loaded = { byId: {}, weeks: {} };

/** On sign-in, load from four weeks back to eight ahead in one go (91 days; the backend allows 92) */
const WEEKS_BACK = 4;
const WEEKS_AHEAD = 8;

const weekKeyOf = (date: Date) => toDateKey(startOfWeek(date));

type SessionsContextValue = {
  /** Sessions in the week containing `date`, in local time. Cancelled ones are left out */
  sessionsForWeek: (date: Date) => Session[];
  /** Whether that week's sessions have arrived; until then, don't say a day is clear */
  weekStatus: (date: Date) => WeekStatus;
  /** Loads these weeks if they aren't already loaded or on their way. Call from an effect */
  requestWeeks: (dates: Date[]) => void;
  /** Every loaded session still to come, soonest first: for each client's next session */
  upcomingSessions: Session[];
  /** Start times on a date where a session of `length` minutes fits */
  freeTimesOn: (dateKey: string, length: number) => number[];
  /** Books on the server. Throws an ApiError with a calm message, e.g. when the time overlaps another session */
  book: (booking: NewBooking) => Promise<Session>;
  links: BookingLink[];
  addLink: (link: BookingLink) => void;
  /** Saved booking links have loaded */
  ready: boolean;
};

const SessionsContext = createContext<SessionsContextValue | null>(null);

/**
 * Sessions for the whole app, from the backend and held in memory. Times arrive in UTC and are shown in
 * the phone's time zone. Booking links stay on the phone until the backend has /booking-links.
 */
export function SessionsProvider({ children }: { children: ReactNode }) {
  const [phone, setPhone, ready] = usePersistedState("melfi:booking-links", { links: [] as BookingLink[] });
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();
  const { clientById, loaded: clientsLoaded } = useClients();
  const { schedule, placeById } = useSchedule();
  const { connections } = useCalendars();

  const [loaded, setLoaded] = useState<Loaded>(empty);
  const mine = isSignedIn && loaded.owner === userId ? loaded : empty;
  // Requests on their way, so the same weeks aren't asked for twice
  const inFlight = useRef(new Set<string>());

  /** Fetches from Monday of `from` to Sunday of `to`, and records those weeks as loaded (or failed) */
  const fetchWeeks = useCallback(
    (owner: string, from: Date, to: Date) => {
      const first = startOfWeek(from);
      const weekKeys: string[] = [];
      for (let monday = first; monday <= to; monday = addDays(monday, 7)) weekKeys.push(toDateKey(monday));
      const wanted = weekKeys.filter((k) => !inFlight.current.has(`${owner}:${k}`));
      if (wanted.length === 0) return;
      wanted.forEach((k) => inFlight.current.add(`${owner}:${k}`));

      const lastSunday = addDays(fromDateKey(wanted[wanted.length - 1]), 6);
      const record = (status: WeekStatus, sessions: ApiSession[] = []) => {
        wanted.forEach((k) => inFlight.current.delete(`${owner}:${k}`));
        setLoaded((current) => {
          const base = current.owner === owner ? current : { owner, byId: {}, weeks: {} };
          return {
            owner,
            byId: { ...base.byId, ...Object.fromEntries(sessions.map((s) => [s.id, s])) },
            weeks: { ...base.weeks, ...Object.fromEntries(wanted.map((k) => [k, status])) },
          };
        });
      };

      getSessions(api, wanted[0], toDateKey(lastSunday), deviceTimeZone())
        .then((sessions) => record("loaded", sessions))
        .catch(() => record("failed"));
    },
    [api],
  );

  // Signed in (or switched account): load the weeks around now
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    const now = new Date();
    fetchWeeks(userId, addDays(now, -7 * WEEKS_BACK), addDays(now, 7 * WEEKS_AHEAD));
  }, [isLoaded, isSignedIn, userId, fetchWeeks]);

  const requestWeeks = useCallback(
    (dates: Date[]) => {
      if (!userId) return;
      for (const date of dates) {
        const status = mine.weeks[weekKeyOf(date)];
        // Not yet asked for, or failed last time: try (again)
        if (status !== "loaded") fetchWeeks(userId, date, date);
      }
    },
    [userId, mine.weeks, fetchWeeks],
  );

  const weekStatus = useCallback((date: Date): WeekStatus => mine.weeks[weekKeyOf(date)] ?? "loading", [mine.weeks]);

  /** Every loaded session in the app's shape, leaving out cancelled ones and clients who've been erased */
  const allSessions = useMemo(() => {
    const now = new Date();
    return Object.values(mine.byId)
      .filter((s) => !clientsLoaded || clientById(s.clientId))
      .map((s) => sessionFromApi(s, clientById(s.clientId)?.name ?? "Client", placeById(s.locationId), now))
      .filter((s): s is Session => s !== undefined);
  }, [mine.byId, clientsLoaded, clientById, placeById]);

  const sessionsForWeek = useCallback(
    (date: Date) => {
      const weekKey = weekKeyOf(date);
      return allSessions.filter((s) => weekKeyOf(fromDateKey(s.date)) === weekKey);
    },
    [allSessions],
  );

  const upcomingSessions = useMemo(
    () =>
      allSessions
        .filter((s) => s.status === "upcoming")
        .sort((a, b) => `${a.date} ${a.startsAt}`.localeCompare(`${b.date} ${b.startsAt}`)),
    [allSessions],
  );

  const freeTimesOn = useCallback(
    (dateKey: string, length: number) => {
      const date = fromDateKey(dateKey);
      const blocking = connections.filter((c) => c.blockAvailability).map((c) => c.provider);
      const busy = [
        ...sessionsForWeek(date).filter((s) => s.date === dateKey),
        ...getExternalEventsForWeek(date, blocking).filter((e) => e.date === dateKey),
      ];
      return freeStartTimes(schedule, dateKey, length, busy);
    },
    [connections, schedule, sessionsForWeek],
  );

  const book = useCallback(
    async (booking: NewBooking) => {
      let created: ApiSession;
      try {
        created = await createSession(api, newSessionToApi(booking));
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          throw new ApiError(409, "That time overlaps another session. Could another time work?");
        }
        throw e;
      }
      const owner = userId ?? undefined;
      setLoaded((current) => ({ ...current, owner, byId: { ...current.byId, [created.id]: created } }));
      const session = sessionFromApi(created, clientById(created.clientId)?.name ?? "Client", placeById(created.locationId));
      if (!session) throw new ApiError(500, "Something went wrong on our side. Please try again.");
      return session;
    },
    [api, userId, clientById, placeById],
  );

  const value = useMemo<SessionsContextValue>(
    () => ({
      sessionsForWeek,
      weekStatus,
      requestWeeks,
      upcomingSessions,
      freeTimesOn,
      book,
      links: phone.links,
      addLink: (link) => setPhone((p) => ({ ...p, links: [...p.links, link] })),
      ready,
    }),
    [sessionsForWeek, weekStatus, requestWeeks, upcomingSessions, freeTimesOn, book, phone.links, setPhone, ready],
  );

  return <SessionsContext.Provider value={value}>{children}</SessionsContext.Provider>;
}

export function useSessions() {
  const context = useContext(SessionsContext);
  if (!context) throw new Error("useSessions must be used inside SessionsProvider");
  return context;
}
