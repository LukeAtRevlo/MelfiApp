import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { tick } from "@/lib/haptics";
import { maxTextScale } from "@/theme";

type DayPillProps = {
  /** Small letter on top, e.g. "M" */
  initial: string;
  /** Bold value underneath, e.g. the date or the hours worked */
  value: string;
  selected: boolean;
  /** An ink outline for a day worth pointing out (today) when it isn't selected */
  highlighted?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  /** Shown under the pill, e.g. a capacity bar */
  footer?: ReactNode;
  /** Faded and not tappable, e.g. a day that has passed */
  disabled?: boolean;
  /** A day off: the date fades to faint grey (still tappable) */
  muted?: boolean;
};

/** One day in a Monday–Sunday strip. The selected day flips to ink. */
export function DayPill({ initial, value, selected, highlighted, onPress, accessibilityLabel, footer, disabled, muted }: DayPillProps) {
  return (
    <Pressable
      onPress={() => {
        if (!selected) tick();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={accessibilityLabel}
      className={`flex-1 items-center ${disabled ? "opacity-40" : ""}`}
    >
      {/* Kept as a real native view (collapsable={false}): with no background yet, React Native would
          flatten it away, and when selecting the day gives it one, it reappears without its round ends */}
      <View
        collapsable={false}
        // Every pill has a 2px border so they're all the same size; today's is ink, so it's always findable
        className={`w-11 items-center rounded-pill border-2 py-md ${
          selected ? "border-ink bg-ink" : highlighted ? "border-ink" : "border-transparent"
        }`}
      >
        <Text maxFontSizeMultiplier={maxTextScale} className={`font-body text-caption ${selected ? "text-paper-soft" : "text-ink-faint"}`}>
          {initial}
        </Text>
        <Text maxFontSizeMultiplier={maxTextScale} className={`mt-xs font-body-bold text-body ${selected ? "text-paper" : muted ? "text-ink-faint" : "text-ink"}`}>
          {value}
        </Text>
      </View>
      {footer}
    </Pressable>
  );
}
