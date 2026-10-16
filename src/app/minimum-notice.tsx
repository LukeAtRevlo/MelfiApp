import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { OptionList } from "@/components/OptionList";
import { SheetScreen } from "@/components/SheetScreen";
import { MINIMUM_NOTICE_OPTIONS, describeMinimumNotice } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

/** Sheet: how soon clients can book through a link. Booking yourself in the app isn't limited by it. */
export default function MinimumNoticeSheet() {
  const { schedule, updateSchedule } = useSchedule();

  return (
    <SheetScreen
      title="Minimum notice"
      footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}
    >
      <Text className="font-body text-body text-ink-soft">
        Clients booking through a link only see times at least this far ahead, so nothing lands in your diary at
        the last minute. You can still book any free time yourself.
      </Text>

      <View className="mt-lg">
        <OptionList
          options={MINIMUM_NOTICE_OPTIONS}
          value={schedule.minimumNoticeHours}
          onChange={(hours) => updateSchedule((current) => ({ ...current, minimumNoticeHours: hours }))}
          describe={describeMinimumNotice}
        />
      </View>
    </SheetScreen>
  );
}
