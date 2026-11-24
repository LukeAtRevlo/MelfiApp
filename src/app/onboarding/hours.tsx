import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { ScheduleGate } from "@/components/ScheduleGate";
import { HOURS_PRESETS } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

export default function WorkingHours() {
  const { updateSchedule, loaded } = useSchedule();
  const [choice, setChoice] = useState<(typeof HOURS_PRESETS)[number]["id"]>("lunch");

  const next = () => {
    const preset = HOURS_PRESETS.find((p) => p.id === choice);
    if (preset) updateSchedule((current) => ({ ...current, days: preset.days.map((day) => [...day]) }));
    router.push("/onboarding/capacity");
  };

  return (
    <OnboardingScreen
      step={4}
      title={
        <>
          When do you <Emphasis>work</Emphasis>?
        </>
      }
      lead="Pick a starting point. You can fine-tune each day later in Schedule."
      // Hours are saved to the server, so wait until their schedule is there to save into
      footer={<Button label="Continue" fullWidth disabled={!loaded} onPress={next} />}
    >
      <ScheduleGate>
        <View className="gap-sm">
          {HOURS_PRESETS.map((preset) => {
            const isSelected = preset.id === choice;
            return (
              <Pressable
                key={preset.id}
                onPress={() => setChoice(preset.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                className={`min-h-16 flex-row items-center gap-md rounded-row border px-lg py-md ${
                  isSelected ? "border-ink bg-white active:bg-ink-wash" : "border-ink-line bg-white active:bg-ink-wash"
                }`}
              >
                <View className="flex-1">
                  <Text className="font-body-bold text-body text-ink">{preset.title}</Text>
                  <Text className="mt-0.5 font-body text-caption text-ink-muted">{preset.caption}</Text>
                </View>
                <View
                  className={`h-6 w-6 items-center justify-center rounded-pill ${
                    isSelected ? "bg-ink" : "border-2 border-ink-line"
                  }`}
                >
                  {isSelected && <Check color={colors.paper} size={14} strokeWidth={3} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScheduleGate>
    </OnboardingScreen>
  );
}
