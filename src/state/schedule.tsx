import { createContext, useContext, useMemo, type ReactNode } from "react";

import { defaultSchedule, type WeeklySchedule } from "@/data/schedule";
import { usePersistedState } from "@/lib/storage";

type ScheduleContextValue = {
  schedule: WeeklySchedule;
  updateSchedule: (change: (current: WeeklySchedule) => WeeklySchedule) => void;
  /** The saved schedule has loaded */
  ready: boolean;
};

const ScheduleContext = createContext<ScheduleContextValue | null>(null);

/** Holds the working week for the whole app, saved on the device, so Today follows what's set on Schedule. */
export function ScheduleProvider({ children }: { children: ReactNode }) {
  const [schedule, setSchedule, ready] = usePersistedState("melfi:schedule", defaultSchedule);
  const value = useMemo(() => ({ schedule, updateSchedule: setSchedule, ready }), [schedule, setSchedule, ready]);

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("useSchedule must be used inside ScheduleProvider");
  return context;
}
