import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

type DayPillProps = {
  /** Small letter on top, e.g. "M" */
  initial: string;
  /** Bold value underneath, e.g. the date or the hours worked */
  value: string;
  selected: boolean;
  /** Soft grey pill for a day worth pointing out (today) when it isn't selected */
  highlighted?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  /** Shown under the pill, e.g. a capacity bar */
  footer?: ReactNode;
};

/** One day in a Monday–Sunday strip. The selected day flips to ink. */
export function DayPill({ initial, value, selected, highlighted, onPress, accessibilityLabel, footer }: DayPillProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
      className="flex-1 items-center"
    >
      <View
        className={`w-11 items-center rounded-pill py-md ${
          selected ? "bg-ink" : highlighted ? "bg-ink-line" : ""
        }`}
      >
        <Text className={`font-body text-caption ${selected ? "text-paper-soft" : "text-ink-faint"}`}>{initial}</Text>
        <Text className={`mt-xs font-body-bold text-body ${selected ? "text-paper" : "text-ink"}`}>{value}</Text>
      </View>
      {footer}
    </Pressable>
  );
}
