import { Link, Stack } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Logo } from "@/components/Logo";

export default function HomeScreen() {
  return (
    <View className="flex-1 justify-center bg-paper px-xl">
      <Stack.Screen options={{ headerTitle: () => <Logo size={22} /> }} />

      <Text className="font-display text-heading text-ink">
        Your diary, <Text className="font-display-italic">your way</Text>.
      </Text>
      <Text className="mt-lg font-body text-lead text-ink-soft">
        Set your working hours, protect your daily capacity and keep calm space between sessions.
      </Text>

      <Link href="/about" asChild>
        <Pressable
          accessibilityRole="button"
          className="mt-xxxl min-h-11 items-center justify-center self-start rounded-pill bg-yellow px-xxl py-md active:bg-yellow-light"
        >
          <Text className="font-body-bold text-body text-ink">See how melfi works</Text>
        </Pressable>
      </Link>
    </View>
  );
}
