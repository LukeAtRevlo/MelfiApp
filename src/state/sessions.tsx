import { useAuth } from "@clerk/expo";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError, useApi } from "@/api/client";
import {
  createSession,
  getSessions,
  updateSession,
  type ApiSession,
  type ApiSessionStatus,
} from "@/api/sessions";
import { accountReady } from "@/api/me";
import { getExternalEventsForWeek } from "@/data/externalEvents";
import type { Session } from "@/data/sessions";
import { freeStartTimes } from "@/lib/availability";
import { addDays, fromDateKey, startOfWeek, toDateKey } from "@/lib/dates";
import {
  deviceTimeZone,
  newSessionToApi,
  sessionFromApi,
} from "@/lib/sessionMapping";
import { useCalendars } from "@/state/calendars";
import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";

/** What's needed to book: a local date and time, a length (from the session type) and a place */
export type NewBooking = {
  clientId: string;
  placeId: string;
  sessionTypeId?: string;
  date: string;
  startMinutes: number;
  durationMinutes: number;
};

export type WeekStatus = "loading" | "loaded" | "failed";

/** Sessions held in memory, tagged with the account they belong to; weeks record what's been loaded */
type Loaded = {
  owner?: string;
  byId: Record<string, ApiSession>;
  weeks: Record<string, WeekStatus>;
};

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
  /**
   * Loads these weeks if they haven't been asked for yet. Call from an effect. Pass `retry` to try weeks
   * that failed again, e.g. from a Try again button
   */
  requestWeeks: (dates: Date[], retry?: boolean) => void;
  /** Every loaded session still to come, soonest first: for each client's next session */
  upcomingSessions: Session[];
  /** Start times on a date where a session of `length` minutes fits. `except` ignores one session, e.g. the one being moved */
  freeTimesOn: (dateKey: string, length: number, except?: string) => number[];
  /** Books on the server. Throws an ApiError with a calm message, e.g. when the time overlaps another session */
  book: (booking: NewBooking) => Promise<Session>;
  /** One session, if it's loaded (cancelled ones aren't) */
  sessionById: (id: string) => Session | undefined;
  /** Moves a session to another date, time or place. Throws an ApiError, e.g. when it would overlap */
  moveSession: (
    id: string,
    to: Omit<NewBooking, "clientId">,
  ) => Promise<Session>;
  /**
   * Cancels, marks as did-not-attend, or restores ("BOOKED") a session. Throws an ApiError, e.g. when
   * restoring a time that's been taken since
   */
  /** `notifyClient` only when cancelling: emails the client that the session is cancelled */
  setSessionStatus: (id: string, status: ApiSessionStatus, options?: { notifyClient?: boolean }) => Promise<void>;
  /** Loads every loaded week again, e.g. pull to refresh. Resolves once they're back */
  refresh: () => Promise<void>;
};

const SessionsContext = createContext<SessionsContextValue | null>(null);

/**
 * Sessions for the whole app, from the backend and held in memory. Times arrive in UTC and are shown in
 * the phone's time zone.
 */
export function SessionsProvider({ children }: { children: ReactNode }) {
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
      for (let monday = first; monday <= to; monday = addDays(monday, 7))
        weekKeys.push(toDateKey(monday));
      const wanted = weekKeys.filter(
        (k) => !inFlight.current.has(`${owner}:${k}`),
      );
      if (wanted.length === 0) return Promise.resolve();
      wanted.forEach((k) => inFlight.current.add(`${owner}:${k}`));

      const lastSunday = addDays(fromDateKey(wanted[wanted.length - 1]), 6);
      const record = (status: WeekStatus, sessions: ApiSession[] = []) => {
        wanted.forEach((k) => inFlight.current.delete(`${owner}:${k}`));
        setLoaded((current) => {
          const base =
            current.owner === owner ? current : { owner, byId: {}, weeks: {} };
          // A fresh copy of these weeks replaces the old one, so sessions gone from the server go here too
          const fetched = new Set(wanted);
          const kept =
            status === "loaded"
              ? Object.values(base.byId).filter(
                  (s) => !fetched.has(weekKeyOf(new Date(s.startDateTime))),
                )
              : Object.values(base.byId);
          return {
            owner,
            byId: Object.fromEntries(
              [...kept, ...sessions].map((s) => [s.id, s]),
            ),
            weeks: {
              ...base.weeks,
              ...Object.fromEntries(wanted.map((k) => [k, status])),
            },
          };
        });
      };

      return accountReady(api, owner)
        .then(() =>
          getSessions(api, wanted[0], toDateKey(lastSunday), deviceTimeZone()),
        )
        .then((sessions) => record("loaded", sessions))
        .catch(() => record("failed"));
    },
    [api],
  );

  // Signed in (or switched account): load the weeks around now
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    const now = new Date();
    fetchWeeks(
      userId,
      addDays(now, -7 * WEEKS_BACK),
      addDays(now, 7 * WEEKS_AHEAD),
    );
  }, [isLoaded, isSignedIn, userId, fetchWeeks]);

  const requestWeeks = useCallback(
    (dates: Date[], retry = false) => {
      if (!userId) return;
      for (const date of dates) {
        const status = mine.weeks[weekKeyOf(date)];
        // Weeks not asked for yet. A failed week is only tried again when asked (Try again, pull to
        // refresh): retrying by itself would loop for as long as the backend can't be reached
        if (status === undefined || (retry && status === "failed"))
          fetchWeeks(userId, date, date);
      }
    },
    [userId, mine.weeks, fetchWeeks],
  );

  const weekStatus = useCallback(
    (date: Date): WeekStatus => mine.weeks[weekKeyOf(date)] ?? "loading",
    [mine.weeks],
  );

  /** Every loaded session in the app's shape, leaving out cancelled ones and clients who've been erased */
  const allSessions = useMemo(() => {
    const now = new Date();
    return Object.values(mine.byId)
      .filter((s) => !clientsLoaded || clientById(s.clientId))
      .map((s) =>
        sessionFromApi(
          s,
          clientById(s.clientId)?.name ?? "Client",
          placeById(s.locationId),
          now,
        ),
      )
      .filter((s): s is Session => s !== undefined);
  }, [mine.byId, clientsLoaded, clientById, placeById]);

  const sessionsForWeek = useCallback(
    (date: Date) => {
      const weekKey = weekKeyOf(date);
      return allSessions.filter(
        (s) => weekKeyOf(fromDateKey(s.date)) === weekKey,
      );
    },
    [allSessions],
  );

  const upcomingSessions = useMemo(
    () =>
      allSessions
        .filter((s) => s.status === "upcoming")
        .sort((a, b) =>
          `${a.date} ${a.startsAt}`.localeCompare(`${b.date} ${b.startsAt}`),
        ),
    [allSessions],
  );

  const freeTimesOn = useCallback(
    (dateKey: string, length: number, except?: string) => {
      const date = fromDateKey(dateKey);
      const blocking = connections
        .filter((c) => c.blockAvailability)
        .map((c) => c.provider);
      const busy = [
        ...sessionsForWeek(date).filter(
          (s) => s.date === dateKey && s.id !== except,
        ),
        ...getExternalEventsForWeek(date, blocking).filter(
          (e) => e.date === dateKey,
        ),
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
          throw new ApiError(
            409,
            "That time overlaps another session. Could another time work?",
          );
        }
        throw e;
      }
      const owner = userId ?? undefined;
      setLoaded((current) => ({
        ...current,
        owner,
        byId: { ...current.byId, [created.id]: created },
      }));
      const session = sessionFromApi(
        created,
        clientById(created.clientId)?.name ?? "Client",
        placeById(created.locationId),
      );
      if (!session)
        throw new ApiError(
          500,
          "Something went wrong on our side. Please try again.",
        );
      return session;
    },
    [api, userId, clientById, placeById],
  );

  /** Keeps a changed session from the server, and returns it in the app's shape */
  const keep = useCallback(
    (updated: ApiSession) => {
      setLoaded((current) => ({
        ...current,
        owner: userId ?? undefined,
        byId: { ...current.byId, [updated.id]: updated },
      }));
      return sessionFromApi(
        updated,
        clientById(updated.clientId)?.name ?? "Client",
        placeById(updated.locationId),
      );
    },
    [userId, clientById, placeById],
  );

  const overlapMessage = (e: unknown) =>
    e instanceof ApiError && e.status === 409
      ? new ApiError(
          409,
          "That time overlaps another session. Could another time work?",
        )
      : e;

  const sessionById = useCallback(
    (id: string) => allSessions.find((s) => s.id === id),
    [allSessions],
  );

  const moveSession = useCallback(
    async (id: string, to: Omit<NewBooking, "clientId">) => {
      const { clientId: _unused, ...times } = newSessionToApi({
        ...to,
        clientId: "",
      });
      try {
        const session = keep(await updateSession(api, id, times));
        if (!session)
          throw new ApiError(
            500,
            "Something went wrong on our side. Please try again.",
          );
        return session;
      } catch (e) {
        throw overlapMessage(e);
      }
    },
    [api, keep],
  );

  const setSessionStatus = useCallback(
    async (id: string, status: ApiSessionStatus, options?: { notifyClient?: boolean }) => {
      try {
        const tell = status === "CANCELLED" && options?.notifyClient;
        keep(await updateSession(api, id, tell ? { status, notifyClient: true } : { status }));
      } catch (e) {
        throw overlapMessage(e);
      }
    },
    [api, keep],
  );

  const refresh = useCallback(async () => {
    if (!userId) return;
    const keys = Object.keys(mine.weeks).sort();
    const now = new Date();
    if (keys.length === 0) {
      await fetchWeeks(
        userId,
        addDays(now, -7 * WEEKS_BACK),
        addDays(now, 7 * WEEKS_AHEAD),
      );
      return;
    }
    // In runs of at most 13 weeks, as the backend allows up to 92 days per request
    const runs: string[][] = [];
    for (const key of keys) {
      const run = runs[runs.length - 1];
      if (
        run &&
        run.length < 13 &&
        toDateKey(addDays(fromDateKey(run[run.length - 1]), 7)) === key
      )
        run.push(key);
      else runs.push([key]);
    }
    await Promise.all(
      runs.map((run) =>
        fetchWeeks(
          userId,
          fromDateKey(run[0]),
          fromDateKey(run[run.length - 1]),
        ),
      ),
    );
  }, [userId, mine.weeks, fetchWeeks]);

  const value = useMemo<SessionsContextValue>(
    () => ({
      sessionsForWeek,
      weekStatus,
      requestWeeks,
      upcomingSessions,
      freeTimesOn,
      book,
      sessionById,
      moveSession,
      setSessionStatus,
      refresh,
    }),
    [
      sessionsForWeek,
      weekStatus,
      requestWeeks,
      upcomingSessions,
      freeTimesOn,
      book,
      sessionById,
      moveSession,
      setSessionStatus,
      refresh,
    ],
  );

  return (
    <SessionsContext.Provider value={value}>
      {children}
    </SessionsContext.Provider>
  );
}

export function useSessions() {
  const context = useContext(SessionsContext);
  if (!context)
    throw new Error("useSessions must be used inside SessionsProvider");
  return context;
}
