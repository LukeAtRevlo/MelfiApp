import { Stack } from "expo-router";

import { colors } from "@/theme";

/** The first-run walkthrough: one question per screen, sliding forward. */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }} />;
}
