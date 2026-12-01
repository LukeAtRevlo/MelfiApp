import { Text, Pressable, View } from "react-native";

import { tick } from "@/lib/haptics";
import { maxTextScale } from "@/theme";

type ChoiceChipsProps<T extends string | number> = {
  options: readonly { value: T; label: string; accessibilityLabel?: string }[];
  /** The chosen values; one for a single choice */
  selected: readonly T[];
  onPress: (value: T) => void;
  /** Several can be chosen at once (checkboxes rather than radio buttons) */
  multiple?: boolean;
  /** Read out before the options, e.g. "Length" */
  label: string;
};

/** Pills that wrap onto new lines. A chosen pill flips to ink with paper text. */
export function ChoiceChips<T extends string | number>({ options, selected, onPress, multiple, label }: ChoiceChipsProps<T>) {
  return (
    <View
      accessibilityRole={multiple ? undefined : "radiogroup"}
      accessibilityLabel={label}
      className="flex-row flex-wrap gap-sm"
    >
      {options.map((option) => {
        const isSelected = selected.includes(option.value);
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              tick();
              onPress(option.value);
            }}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={option.accessibilityLabel}
            className={`min-h-11 justify-center rounded-pill px-lg ${
              // Both states keep a press style: NativeWind loses styles when one is added or removed
              isSelected ? "bg-ink active:bg-ink-soft" : "border border-ink-line bg-white active:bg-ink-wash"
            }`}
          >
            <Text maxFontSizeMultiplier={maxTextScale} className={`font-body-bold text-body ${isSelected ? "text-paper" : "text-ink"}`}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Add `value` if it's missing, remove it if it's there, keeping at least one chosen. */
export function toggleChoice<T>(selected: readonly T[], value: T): T[] {
  if (!selected.includes(value)) return [...selected, value];
  return selected.length > 1 ? selected.filter((v) => v !== value) : [...selected];
}
