import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { defaultSchedule, type WeeklySchedule } from "@/data/schedule";

type ScheduleContextValue = {
  schedule: WeeklySchedule;
  updateSchedule: (change: (current: WeeklySchedule) => WeeklySchedule) => void;
};

const ScheduleContext = createContext<ScheduleContextValue | null>(null);

/**
 * Holds the working week for the whole app, so Today's capacity follows what's set on Schedule.
 * In memory only for now: changes reset when the app restarts.
 */
export function ScheduleProvider({ children }: { children: ReactNode }) {
  const [schedule, setSchedule] = useState(defaultSchedule);
  const value = useMemo(() => ({ schedule, updateSchedule: setSchedule }), [schedule]);

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("useSchedule must be used inside ScheduleProvider");
  return context;
}
