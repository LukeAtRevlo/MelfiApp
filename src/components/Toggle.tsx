import { Pressable, View } from "react-native";

import { toggle } from "@/lib/haptics";

type ToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  /** What the switch controls, read out by screen readers */
  label: string;
};

/** Ink track with a paper knob when on; a faint track when off. */
export function Toggle({ value, onChange, label }: ToggleProps) {
  return (
    <Pressable
      onPress={() => {
        toggle(!value);
        onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      className={`h-8 w-14 justify-center rounded-pill px-1 ${value ? "items-end bg-ink" : "items-start bg-ink-line"}`}
    >
      <View className="h-6 w-6 rounded-pill bg-paper" />
    </Pressable>
  );
}
