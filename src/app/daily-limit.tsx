import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { DailyLimitControl } from "@/components/DailyLimitControl";
import { SheetScreen } from "@/components/SheetScreen";
import { useSchedule } from "@/state/schedule";

/** Sheet: the most sessions a day, or no limit. */
export default function DailyLimitSheet() {
  const { schedule, updateSchedule } = useSchedule();

  return (
    <SheetScreen
      title="Daily limit"
      footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}
    >
      <Text className="font-body text-body text-ink-soft">
        The most sessions you want in one day, so a full day stays full.
      </Text>
      <View className="mt-xl">
        <DailyLimitControl
          value={schedule.dailyCapacity}
          onChange={(limit) => updateSchedule((current) => ({ ...current, dailyCapacity: limit }))}
        />
      </View>
    </SheetScreen>
  );
}
