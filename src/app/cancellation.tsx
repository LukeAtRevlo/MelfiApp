import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { OptionList } from "@/components/OptionList";
import { SheetScreen } from "@/components/SheetScreen";
import { CANCELLATION_OPTIONS, describeCancellation } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

/**
 * Sheet: how late clients can cancel or move a session themselves.
 * TODO: enforce this on client booking pages once they exist.
 */
export default function CancellationSheet() {
  const { schedule, updateSchedule } = useSchedule();

  return (
    <SheetScreen
      title="Cancellation notice"
      footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}
    >
      <Text className="font-body text-body text-ink-soft">
        Clients can cancel or move a session themselves until this point. After that, they&apos;re asked to get in touch
        with you instead.
      </Text>

      <View className="mt-lg">
        <OptionList
          options={CANCELLATION_OPTIONS}
          value={schedule.cancellationHours}
          onChange={(hours) => updateSchedule((current) => ({ ...current, cancellationHours: hours }))}
          describe={describeCancellation}
        />
      </View>
    </SheetScreen>
  );
}
