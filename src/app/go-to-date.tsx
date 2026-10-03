import { router } from "expo-router";

import { Button } from "@/components/Button";
import { MonthCalendar } from "@/components/MonthCalendar";
import { SheetScreen } from "@/components/SheetScreen";
import { toDateKey } from "@/lib/dates";
import { useViewDate } from "@/state/viewDate";

/** Sheet: jump Today to any date, past or future. */
export default function GoToDateSheet() {
  const { viewDate, setViewDate } = useViewDate();
  const today = toDateKey(new Date());

  const go = (dateKey: string) => {
    setViewDate(dateKey);
    router.back();
  };

  return (
    <SheetScreen
      title="Go to a date"
      footer={viewDate !== today && <Button label="Back to today" variant="quiet" fullWidth onPress={() => go(today)} />}
    >
      <MonthCalendar selected={viewDate} onSelect={go} />
    </SheetScreen>
  );
}
