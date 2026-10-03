import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import { getExternalEventsForWeek } from "@/data/externalEvents";
import { getSessionsForWeek, statusAt, type Session } from "@/data/sessions";
import { freeStartTimes } from "@/lib/availability";
import { fromDateKey, startOfWeek, toDateKey } from "@/lib/dates";
import { usePersistedState } from "@/lib/storage";
import { useCalendars } from "@/state/calendars";
import { useSchedule } from "@/state/schedule";

/** A session booked in the app; its status is worked out when it's read */
export type BookedSession = Omit<Session, "status">;

/**
 * Times offered to one client through a magic link. Only an id is in the link itself;
 * the booking page shows nothing personal until the client has entered a one-time code.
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

type SessionsState = { booked: BookedSession[]; links: BookingLink[] };

type SessionsContextValue = {
  /** Every session in the week containing `date`: sample ones plus those booked in the app */
  sessionsForWeek: (date: Date) => Session[];
  /** Start times on a date where a session of `length` minutes fits */
  freeTimesOn: (dateKey: string, length: number) => number[];
  book: (session: BookedSession) => void;
  links: BookingLink[];
  addLink: (link: BookingLink) => void;
  /** The saved sessions have loaded */
  ready: boolean;
};

const SessionsContext = createContext<SessionsContextValue | null>(null);

const initialState: SessionsState = { booked: [], links: [] };

/** Sessions and booking links for the whole app, saved on the device until the real diary exists. */
export function SessionsProvider({ children }: { children: ReactNode }) {
  const [state, setState, ready] = usePersistedState("melfi:sessions", initialState);
  const { schedule } = useSchedule();
  const { connections } = useCalendars();

  const sessionsForWeek = useCallback(
    (date: Date) => {
      const weekKey = toDateKey(startOfWeek(date));
      const booked = state.booked
        .filter((s) => toDateKey(startOfWeek(fromDateKey(s.date))) === weekKey)
        .map((s) => ({ ...s, status: statusAt(s.date, s.startsAt, s.durationMinutes) }));
      return [...getSessionsForWeek(date), ...booked];
    },
    [state.booked],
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

  const value = useMemo<SessionsContextValue>(
    () => ({
      sessionsForWeek,
      freeTimesOn,
      book: (session) => setState((s) => ({ ...s, booked: [...s.booked, session] })),
      links: state.links,
      addLink: (link) => setState((s) => ({ ...s, links: [...s.links, link] })),
      ready,
    }),
    [sessionsForWeek, freeTimesOn, state.links, ready, setState],
  );

  return <SessionsContext.Provider value={value}>{children}</SessionsContext.Provider>;
}

export function useSessions() {
  const context = useContext(SessionsContext);
  if (!context) throw new Error("useSessions must be used inside SessionsProvider");
  return context;
}
