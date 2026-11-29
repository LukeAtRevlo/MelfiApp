import { Stack } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";

import { colors, radii } from "@/theme";

/** The first-run walkthrough: one question per screen, sliding forward. */
export default function OnboardingLayout() {
  // The iPhone slide on Android too; with Reduce Motion on, each step just appears
  const reduceMotion = useReducedMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
        animation: reduceMotion ? "none" : "ios_from_right",
      }}
    >
      {/* Listed first so the walkthrough opens on the welcome screen: Expo Router starts a stack on its
          first listed screen, which would otherwise be the place sheet below */}
      <Stack.Screen name="index" />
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
      {/* Adding or editing a session type, over the sessions step. No swipe-to-dismiss: the length is a wheel */}
      <Stack.Screen
        name="session-type/[id]"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: "fitToContents",
          sheetGrabberVisible: true,
          sheetCornerRadius: radii.card,
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}
