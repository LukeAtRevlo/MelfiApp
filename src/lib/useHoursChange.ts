import { useCallback } from "react";

import type { WeeklySchedule } from "@/data/schedule";
import { fromDateKey } from "@/lib/dates";
import { confirmWithWarning } from "@/lib/haptics";
import { describeStranded, strandedSessions } from "@/lib/strandedSessions";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";

/** How many sessions to name in the warning; the rest are counted */
const NAMED = 3;

const when = (date: string, startsAt: string) =>
  `${fromDateKey(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} at ${startsAt}`;

/**
 * Changing working hours, with a check first: if booked sessions would fall outside the new hours,
 * ask before saving ("2 booked sessions fall outside your new hours"). The sessions stay booked either
 * way; they then show in Updates to move. Checks the sessions loaded on the phone (up to eight weeks
 * ahead). `then` runs once the change is saved, e.g. closing the sheet.
 */
export function useHoursChange() {
  const { schedule, updateSchedule } = useSchedule();
  const { upcomingSessions } = useSessions();

  return useCallback(
    (change: (current: WeeklySchedule) => WeeklySchedule, then?: () => void) => {
      const apply = () => {
        updateSchedule(change);
        then?.();
      };
      const stranded = strandedSessions(upcomingSessions, schedule, change(schedule));
      if (stranded.length === 0) return apply();

      const named = stranded.slice(0, NAMED).map((s) => `${s.clientName}, ${when(s.date, s.startsAt)}`);
      const more = stranded.length - named.length;
      confirmWithWarning(
        describeStranded(stranded.length),
        `${named.join("\n")}${more > 0 ? `\nand ${more} more` : ""}\n\n` +
          "They'll stay booked. You can move them from Updates, or keep them.",
        [
          { text: "Go back", style: "cancel" },
          { text: "Change hours anyway", onPress: apply },
        ],
      );
    },
    [schedule, updateSchedule, upcomingSessions],
  );
}
