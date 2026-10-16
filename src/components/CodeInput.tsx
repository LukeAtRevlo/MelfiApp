import { Text, TextInput, View } from "react-native";

type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
};

/**
 * A one-time code as a row of boxes. A single hidden text field sits on top and takes the typing,
 * so paste and the keyboard's "from Messages / Mail" code suggestion both work.
 */
export function CodeInput({ value, onChange, length = 6 }: CodeInputProps) {
  return (
    <View>
      <View className="flex-row gap-sm" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length }, (_, i) => {
          const isCurrent = i === Math.min(value.length, length - 1);
          return (
            <View
              key={i}
              className={`h-16 flex-1 items-center justify-center rounded-row border bg-white ${
                isCurrent ? "border-ink" : "border-ink-line"
              }`}
            >
              <Text className="font-display text-title text-ink">{value[i] ?? ""}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus
        caretHidden
        testID="code"
        accessibilityLabel={`${length}-digit code`}
        className="absolute bottom-0 left-0 right-0 top-0 text-transparent opacity-0"
      />
    </View>
  );
}
