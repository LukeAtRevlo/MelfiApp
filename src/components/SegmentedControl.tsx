import { Pressable, Text, View } from "react-native";

import { tick } from "@/lib/haptics";
import { maxTextScale } from "@/theme";

type SegmentedControlProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Switches between views of one screen: a white pill with the chosen option in ink, like the tab bar. */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-pill border border-ink-line bg-white p-xs">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (!isSelected) tick();
              onChange(option.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            className={`min-h-11 flex-1 items-center justify-center rounded-pill px-md ${
              // Both states keep a press style: NativeWind loses styles when one is added or removed
              isSelected ? "bg-ink active:bg-ink-soft" : "active:bg-ink-wash"
            }`}
          >
            <Text
              maxFontSizeMultiplier={maxTextScale}
              className={`font-body-bold text-body ${isSelected ? "text-paper" : "text-ink-muted"}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
