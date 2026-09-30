import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

import { Emphasis } from "@/components/Emphasis";

export default function NotFoundScreen() {
  return (
    <View className="flex-1 justify-center bg-paper px-xl">
      <Stack.Screen options={{ title: "Not found" }} />

      <Text className="font-display text-title text-ink">
        This page <Emphasis>isn’t</Emphasis> here.
      </Text>
      <Text className="mt-md font-body text-body text-ink-soft">
        It may have moved. Let’s take you back to your diary.
      </Text>

      <Link href="/" className="mt-xxl self-start py-md font-body-bold text-body text-ink">
        Go to home
      </Link>
    </View>
  );
}
