import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { OptionList } from "@/components/OptionList";
import { SheetScreen } from "@/components/SheetScreen";
import { BUFFER_OPTIONS } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

const describe = (minutes: number) => (minutes === 0 ? "No buffer" : `${minutes} minutes`);

/** Sheet: time kept clear between sessions. */
export default function BufferSheet() {
  const { schedule, updateSchedule } = useSchedule();

  return (
    <SheetScreen title="Buffer" footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}>
      <Text className="font-body text-body text-ink-soft">
        Time kept clear after each session, to breathe and write notes.
      </Text>

      <View className="mt-lg">
        <OptionList
          options={BUFFER_OPTIONS}
          value={schedule.bufferMinutes}
          onChange={(minutes) => updateSchedule((current) => ({ ...current, bufferMinutes: minutes }))}
          describe={describe}
        />
      </View>
    </SheetScreen>
  );
}
