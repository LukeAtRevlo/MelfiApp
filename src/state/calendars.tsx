import { createContext, useContext, useMemo, type ReactNode } from "react";

import { CALENDAR_SYNC_ENABLED } from "@/lib/features";
import { usePersistedState } from "@/lib/storage";

export type CalendarProvider = "google" | "outlook";

export const PROVIDERS: CalendarProvider[] = ["google", "outlook"];

export const PROVIDER_NAMES: Record<CalendarProvider, { full: string; short: string }> = {
  google: { full: "Google Calendar", short: "Google" },
  outlook: { full: "Outlook Calendar", short: "Outlook" },
};

export type CalendarConnection = {
  provider: CalendarProvider;
  /** Events in this calendar keep those times free for booking */
  blockAvailability: boolean;
  /** melfi sessions are added to this calendar */
  addSessions: boolean;
};

type CalendarState = {
  connections: CalendarConnection[];
  /**
   * Off by default: calendars are often shared and shown on lock screens, so sessions are
   * titled "melfi session" unless the therapist opts in. See DESIGN.md section 8.
   */
  includeClientNames: boolean;
  /** The one-time "connect your calendar" card on Today has been dismissed */
  promptDismissed: boolean;
};

type CalendarContextValue = CalendarState & {
  /** The saved calendar settings have loaded */
  ready: boolean;
  connect: (provider: CalendarProvider) => void;
  disconnect: (provider: CalendarProvider) => void;
  updateConnection: (provider: CalendarProvider, change: Partial<CalendarConnection>) => void;
  setIncludeClientNames: (value: boolean) => void;
  dismissPrompt: () => void;
};

const CalendarContext = createContext<CalendarContextValue | null>(null);

const initialState: CalendarState = { connections: [], includeClientNames: false, promptDismissed: false };

/** Connected calendars for the whole app, saved on the device. */
export function CalendarsProvider({ children }: { children: ReactNode }) {
  const [state, setState, ready] = usePersistedState("melfi:calendars", initialState);

  const value = useMemo<CalendarContextValue>(
    () => ({
      ...state,
      // Hidden until real sync exists (see lib/features): anything saved from the simulation is ignored
      connections: CALENDAR_SYNC_ENABLED ? state.connections : [],
      ready,
      connect: (provider) =>
        setState((s) =>
          s.connections.some((c) => c.provider === provider)
            ? s
            : { ...s, connections: [...s.connections, { provider, blockAvailability: true, addSessions: true }] },
        ),
      disconnect: (provider) =>
        setState((s) => ({ ...s, connections: s.connections.filter((c) => c.provider !== provider) })),
      updateConnection: (provider, change) =>
        setState((s) => ({
          ...s,
          connections: s.connections.map((c) => (c.provider === provider ? { ...c, ...change } : c)),
        })),
      setIncludeClientNames: (includeClientNames) => setState((s) => ({ ...s, includeClientNames })),
      dismissPrompt: () => setState((s) => ({ ...s, promptDismissed: true })),
    }),
    [state, ready, setState],
  );

  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

export function useCalendars() {
  const context = useContext(CalendarContext);
  if (!context) throw new Error("useCalendars must be used inside CalendarsProvider");
  return context;
}

/** "Google and Outlook", for status lines */
export function describeConnected(connections: CalendarConnection[]) {
  return connections.map((c) => PROVIDER_NAMES[c.provider].short).join(" and ");
}
