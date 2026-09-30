import { Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { Stepper } from "@/components/Stepper";
import { CAPACITY_RANGE } from "@/data/schedule";

type LimitSheetProps = {
  visible: boolean;
  value: number;
  onChange: (value: number) => void;
  onClose: () => void;
};

export function LimitSheet({ visible, value, onChange, onClose }: LimitSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      title="Daily limit"
      onClose={onClose}
      footer={<Button label="Done" variant="dark" fullWidth onPress={onClose} />}
    >
      <Text className="font-body text-body text-ink-soft">
        The most sessions you want in one day. Busier days are flagged gently, never blocked.
      </Text>
      <View className="mt-xxl items-center">
        <Stepper
          value={value}
          min={CAPACITY_RANGE.min}
          max={CAPACITY_RANGE.max}
          unit="sessions a day"
          onChange={onChange}
        />
        <Text className="mt-sm font-body text-caption text-ink-faint">sessions a day</Text>
      </View>
    </BottomSheet>
  );
}
