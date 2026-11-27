import { Stack } from "expo-router";

import { colors, radii } from "@/theme";

/** The first-run walkthrough: one question per screen, sliding forward. */
export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
      {/* Adding a place opens as a sheet over the places step, as it does from Schedule */}
      <Stack.Screen
        name="place/[id]"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: "fitToContents",
          sheetGrabberVisible: true,
          sheetCornerRadius: radii.card,
        }}
      />
    </Stack>
  );
}
