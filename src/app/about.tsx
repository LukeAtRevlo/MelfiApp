import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

export default function AboutScreen() {
  return (
    <View className="flex-1 justify-center bg-paper px-xl">
      <Stack.Screen options={{ title: "About" }} />

      <Text className="font-display text-heading text-ink">
        Protect your <Text className="font-display-italic">capacity</Text>.
      </Text>
      <Text className="mt-lg font-body text-lead text-ink-soft">
        Choose how many sessions feel right each day. melfi keeps buffers between them, so your
        week stays kind to you.
      </Text>

      <Link href="/" dismissTo className="mt-xxxl self-start py-md font-body-bold text-body text-ink">
        Back to home
      </Link>
    </View>
  );
}
