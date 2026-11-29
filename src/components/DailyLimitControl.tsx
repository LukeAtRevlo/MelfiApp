import { useState } from "react";
import { Text, View } from "react-native";

import { Stepper } from "@/components/Stepper";
import { ToggleRow } from "@/components/ToggleRow";
import { CAPACITY_RANGE, DEFAULT_DAILY_LIMIT } from "@/data/schedule";

/**
 * The daily limit: on with a number, or off for no limit. Used in the Daily limit sheet and the
 * walkthrough. Switching it back on brings back the last number chosen here (or 4).
 */
export function DailyLimitControl({ value, onChange }: { value: number | null; onChange: (limit: number | null) => void }) {
  const [lastLimit, setLastLimit] = useState(value ?? DEFAULT_DAILY_LIMIT);
  const on = value !== null;

  return (
    <View>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title="Daily limit"
          // Booking links stop offering a day once it's full (the backend's availability); the therapist can still book it
          caption={
            on
              ? "Booking links stop offering a day once it's full. You can still book it yourself."
              : "No limit: booking links offer every free time."
          }
          value={on}
          onChange={(next) => onChange(next ? lastLimit : null)}
          last
        />
      </View>
      {on && (
        <View className="mt-xl items-center">
          <Stepper
            value={value}
            min={CAPACITY_RANGE.min}
            max={CAPACITY_RANGE.max}
            unit="sessions a day"
            onChange={(limit) => {
              setLastLimit(limit);
              onChange(limit);
            }}
          />
          <Text className="mt-sm font-body text-caption text-ink-faint">sessions a day</Text>
        </View>
      )}
    </View>
  );
}
