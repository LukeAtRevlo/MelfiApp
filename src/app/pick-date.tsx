import { router } from "expo-router";
import { Text } from "react-native";

import { MonthCalendar } from "@/components/MonthCalendar";
import { SheetScreen } from "@/components/SheetScreen";
import { toDateKey } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";

/**
 * Sheet: choose the date to change. That date's sheet opens on top (swapping one sheet for another in
 * place isn't reliable on iOS), and its Done closes both.
 */
export default function PickDateSheet() {
  const { schedule } = useSchedule();
  const changed = new Set(Object.keys(schedule.overrides));

  return (
    <SheetScreen title="Change a specific day">
      <Text className="mb-lg font-body text-body text-ink-soft">
        Pick a date to work different hours or take it off. Your usual week stays the same.
      </Text>
      <MonthCalendar
        minDate={toDateKey(new Date())}
        marked={changed}
        onSelect={(date) => router.push({ pathname: "/date/[date]", params: { date, from: "pick-date" } })}
      />
    </SheetScreen>
  );
}
