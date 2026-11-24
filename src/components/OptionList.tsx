import { Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/theme";

type OptionListProps<T extends string | number> = {
  options: readonly T[];
  /** The chosen option; undefined while nothing has been chosen yet */
  value: T | undefined;
  onChange: (value: T) => void;
  /** The words shown for each option */
  describe: (option: T) => string;
};

/** Pick one from a short list: rows in a white card, the chosen one bold with a tick. */
export function OptionList<T extends string | number>({ options, value, onChange, describe }: OptionListProps<T>) {
  return (
    <View accessibilityRole="radiogroup" className="overflow-hidden rounded-card border border-ink-line bg-white">
      {options.map((option, i) => {
        const isSelected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            className={`min-h-14 flex-row items-center justify-between px-lg active:bg-ink-wash ${
              i < options.length - 1 ? "border-b border-ink-line" : ""
            }`}
          >
            <Text className={`text-body ${isSelected ? "font-body-bold text-ink" : "font-body text-ink-soft"}`}>
              {describe(option)}
            </Text>
            {isSelected && <Check color={colors.ink} size={20} strokeWidth={2.5} />}
          </Pressable>
        );
      })}
    </View>
  );
}
