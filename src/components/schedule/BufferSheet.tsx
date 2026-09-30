import { Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { BUFFER_OPTIONS } from "@/data/schedule";
import { colors } from "@/theme";

type BufferSheetProps = {
  visible: boolean;
  value: number;
  onChange: (value: number) => void;
  onClose: () => void;
};

const describe = (minutes: number) => (minutes === 0 ? "No buffer" : `${minutes} minutes`);

export function BufferSheet({ visible, value, onChange, onClose }: BufferSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      title="Buffer"
      onClose={onClose}
      footer={<Button label="Done" variant="dark" fullWidth onPress={onClose} />}
    >
      <Text className="font-body text-body text-ink-soft">
        Time kept clear after each session, to breathe and write notes.
      </Text>

      <View className="mt-lg overflow-hidden rounded-card border border-ink-line bg-white">
        {BUFFER_OPTIONS.map((minutes, i) => {
          const isSelected = minutes === value;
          return (
            <Pressable
              key={minutes}
              onPress={() => onChange(minutes)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              className={`min-h-14 flex-row items-center justify-between px-lg active:bg-ink-wash ${
                i < BUFFER_OPTIONS.length - 1 ? "border-b border-ink-line" : ""
              }`}
            >
              <Text className={`text-body ${isSelected ? "font-body-bold text-ink" : "font-body text-ink-soft"}`}>
                {describe(minutes)}
              </Text>
              {isSelected && <Check color={colors.ink} size={20} strokeWidth={2.5} />}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
