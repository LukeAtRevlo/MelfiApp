import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { toDateKey } from "@/lib/dates";

type ViewDateContextValue = {
  /** The day open on Today, "YYYY-MM-DD" */
  viewDate: string;
  setViewDate: (dateKey: string) => void;
};

const ViewDateContext = createContext<ViewDateContextValue | null>(null);

/**
 * The day being looked at on Today. Shared so the "Go to a date" sheet can change it.
 * Not saved: the app always opens on today.
 */
export function ViewDateProvider({ children }: { children: ReactNode }) {
  const [viewDate, setViewDate] = useState(() => toDateKey(new Date()));
  const value = useMemo(() => ({ viewDate, setViewDate }), [viewDate]);

  return <ViewDateContext.Provider value={value}>{children}</ViewDateContext.Provider>;
}

export function useViewDate() {
  const context = useContext(ViewDateContext);
  if (!context) throw new Error("useViewDate must be used inside ViewDateProvider");
  return context;
}
