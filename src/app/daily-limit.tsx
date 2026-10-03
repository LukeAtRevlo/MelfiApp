import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { Stepper } from "@/components/Stepper";
import { CAPACITY_RANGE } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

/** Sheet: the most sessions a day. */
export default function DailyLimitSheet() {
  const { schedule, updateSchedule } = useSchedule();

  return (
    <SheetScreen
      title="Daily limit"
      footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}
    >
      <Text className="font-body text-body text-ink-soft">
        The most sessions you want in one day. Busier days are flagged gently, never blocked.
      </Text>
      <View className="mt-xxl items-center">
        <Stepper
          value={schedule.dailyCapacity}
          min={CAPACITY_RANGE.min}
          max={CAPACITY_RANGE.max}
          unit="sessions a day"
          onChange={(value) => updateSchedule((current) => ({ ...current, dailyCapacity: value }))}
        />
        <Text className="mt-sm font-body text-caption text-ink-faint">sessions a day</Text>
      </View>
    </SheetScreen>
  );
}
