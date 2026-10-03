import { Pressable, Text, View } from "react-native";

type TextLinkProps = {
  label: string;
  onPress: () => void;
  accessibilityHint?: string;
};

/**
 * The quietest action: ink text with no fill, and a yellow 2px underline while pressed (DESIGN.md: text links).
 * Small to look at, but the touch area is a full 44pt.
 */
export function TextLink({ label, onPress, accessibilityHint }: TextLinkProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityHint={accessibilityHint}
      hitSlop={8}
      className="min-h-11 justify-center"
    >
      {({ pressed }) => (
        <View>
          <Text className="font-body-bold text-body text-ink">{label}</Text>
          <View className="mt-0.5 h-0.5 rounded-pill bg-yellow" style={{ opacity: pressed ? 1 : 0 }} />
        </View>
      )}
    </Pressable>
  );
}
