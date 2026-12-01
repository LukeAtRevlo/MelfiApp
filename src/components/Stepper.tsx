import { Minus, Plus } from "lucide-react-native";
import { Text, View } from "react-native";

import { IconButton } from "@/components/IconButton";
import { tick } from "@/lib/haptics";

type StepperProps = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** What's being counted, for screen readers, e.g. "sessions a day" */
  unit: string;
};

/** A big Lora number between minus and plus buttons. */
export function Stepper({ value, min, max, onChange, unit }: StepperProps) {
  return (
    <View className="flex-row items-center gap-lg">
      <IconButton
        icon={Minus}
        label={`Fewer ${unit}`}
        disabled={value <= min}
        onPress={() => {
          tick();
          onChange(value - 1);
        }}
      />
      <Text
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${value} ${unit}`}
        className="min-w-11 text-center font-display text-heading text-ink"
      >
        {value}
      </Text>
      <IconButton icon={Plus} label={`More ${unit}`} disabled={value >= max}
        onPress={() => {
          tick();
          onChange(value + 1);
        }}
      />
    </View>
  );
}
