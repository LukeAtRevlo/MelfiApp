import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CALENDAR_SYNC_ENABLED } from "@/lib/features";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { Stepper } from "@/components/Stepper";
import { BUFFER_OPTIONS, CAPACITY_RANGE } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

export default function Capacity() {
  const { schedule, updateSchedule } = useSchedule();

  return (
    <OnboardingScreen
      step={4}
      title={
        <>
          Protect your <Emphasis>capacity</Emphasis>.
        </>
      }
      lead="The most sessions you want in a day, and time to breathe between them."
      footer={
        <Button
          label="Continue"
          fullWidth
          onPress={() => router.push(CALENDAR_SYNC_ENABLED ? "/onboarding/calendar" : "/onboarding/done")}
        />
      }
    >
      <Text className="font-body text-caption text-ink-faint">Daily limit</Text>
      <View className="mt-md items-center">
        <Stepper
          value={schedule.dailyCapacity}
          min={CAPACITY_RANGE.min}
          max={CAPACITY_RANGE.max}
          unit="sessions a day"
          onChange={(value) => updateSchedule((current) => ({ ...current, dailyCapacity: value }))}
        />
        <Text className="mt-sm font-body text-caption text-ink-faint">sessions a day</Text>
      </View>

      <Text className="mt-xxl font-body text-caption text-ink-faint">Buffer between sessions</Text>
      <View accessibilityRole="radiogroup" className="mt-md flex-row gap-xs">
        {BUFFER_OPTIONS.map((minutes) => {
          const isSelected = minutes === schedule.bufferMinutes;
          return (
            <Pressable
              key={minutes}
              onPress={() => updateSchedule((current) => ({ ...current, bufferMinutes: minutes }))}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={minutes === 0 ? "No buffer" : `${minutes} minutes`}
              className={`min-h-12 flex-1 items-center justify-center rounded-pill ${
                isSelected ? "bg-ink active:bg-ink-soft" : "bg-ink-wash active:bg-ink-line"
              }`}
            >
              <Text className={`font-body-bold text-body ${isSelected ? "text-paper" : "text-ink"}`}>
                {minutes === 0 ? "None" : minutes}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text className="mt-sm text-center font-body text-caption text-ink-muted">
        {schedule.bufferMinutes === 0 ? "Sessions can run back to back" : `${schedule.bufferMinutes} minutes kept clear after each session`}
      </Text>
    </OnboardingScreen>
  );
}
