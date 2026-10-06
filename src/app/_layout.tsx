import "../../global.css";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { Lexend_400Regular, Lexend_700Bold } from "@expo-google-fonts/lexend";
import {
  Lora_400Regular,
  Lora_400Regular_Italic,
  Lora_500Medium,
  Lora_500Medium_Italic,
} from "@expo-google-fonts/lora";
import { useFonts } from "expo-font";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";

import { ToastProvider } from "@/components/Toast";
import { useInApp } from "@/lib/auth";
import { clearRetiredStorage } from "@/lib/storage";
import { CalendarsProvider, useCalendars } from "@/state/calendars";
import { ClientsProvider } from "@/state/clients";
import { ProfileProvider, useProfile } from "@/state/profile";
import { ScheduleProvider, useSchedule } from "@/state/schedule";
import { SessionsProvider, useSessions } from "@/state/sessions";
import { SubscriptionProvider, useSubscription } from "@/state/subscription";
import { ViewDateProvider } from "@/state/viewDate";
import { colors, fonts, fontSizes, radii } from "@/theme";

SplashScreen.preventAutoHideAsync();
clearRetiredStorage();

function clerkPublishableKey(): string {
  const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!key) throw new Error("Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to .env.local (see .env.example), then restart Expo.");
  return key;
}

const publishableKey = clerkPublishableKey();

/** Native bottom sheets: they size to their content, with a grabber and melfi's card corners. */
const sheet = {
  presentation: "formSheet" as const,
  sheetAllowedDetents: "fitToContents" as const,
  sheetGrabberVisible: true,
  sheetCornerRadius: radii.card,
  headerShown: false,
  contentStyle: { backgroundColor: colors.paper },
};

/** Full-screen forms that slide up, with Cancel in the header since iOS shows no back button there */
const form = (title: string) => ({
  presentation: "modal" as const,
  title,
  headerLeft: () => (
    <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={12} className="min-h-11 justify-center">
      <Text className="font-body text-body text-ink">Cancel</Text>
    </Pressable>
  ),
});

/**
 * Waits for Clerk and saved data before showing anything. The app needs a signed-in Clerk account
 * and a finished walkthrough; otherwise the walkthrough and sign-in screens are shown.
 * When either flips, Expo Router moves between the two on its own.
 */
function AppStack() {
  const auth = useAuth();
  const inApp = useInApp();
  const profile = useProfile();
  const schedule = useSchedule();
  const calendars = useCalendars();
  const sessions = useSessions();
  const subscription = useSubscription();
  // At start-up, also wait to know whether they're subscribed, so a subscriber never glimpses the paywall
  const ready =
    auth.isLoaded &&
    profile.ready &&
    schedule.ready &&
    calendars.ready &&
    sessions.ready &&
    (!auth.isSignedIn || subscription.status !== "checking");
  // Through the walkthrough: subscribers get the diary, everyone else the paywall
  const subscribed = subscription.status === "active";

  // Wait only once, behind the splash screen. Later loads (after signing in, say) happen with the
  // screens in place: unmounting the navigator then would send someone back to the start of sign-up.
  const [started, setStarted] = useState(false);
  if (ready && !started) setStarted(true);

  useEffect(() => {
    if (started) SplashScreen.hideAsync();
  }, [started]);

  if (!started) return null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: fonts.display, fontSize: fontSizes.body },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Protected guard={inApp && subscribed}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        <Stack.Screen name="settings/index" options={{ title: "Settings" }} />
        <Stack.Screen name="settings/calendars" options={{ title: "Calendars" }} />
        <Stack.Screen name="settings/profile" options={{ title: "Profile" }} />

        <Stack.Screen name="day/[day]" options={sheet} />
        <Stack.Screen name="date/[date]" options={sheet} />
        <Stack.Screen name="pick-date" options={sheet} />
        <Stack.Screen name="go-to-date" options={sheet} />
        {/* No swipe-to-dismiss here, so dragging a time wheel can't close the sheet */}
        <Stack.Screen name="hours" options={{ ...sheet, gestureEnabled: false }} />
        <Stack.Screen name="daily-limit" options={sheet} />
        <Stack.Screen name="buffer" options={sheet} />
        <Stack.Screen name="session-type/[id]" options={sheet} />
        <Stack.Screen name="cancellation" options={sheet} />
        <Stack.Screen name="place/[id]" options={sheet} />
        <Stack.Screen name="new-session" options={sheet} />
        <Stack.Screen name="book" options={form("Book a session")} />
        <Stack.Screen name="booking-link" options={form("Send a booking link")} />
        <Stack.Screen name="client/[id]" options={sheet} />
        <Stack.Screen name="session/[id]" options={sheet} />
        <Stack.Screen name="new-client" options={sheet} />
        <Stack.Screen name="connect/[provider]" options={sheet} />
      </Stack.Protected>

      <Stack.Protected guard={inApp && !subscribed}>
        <Stack.Screen name="subscribe" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!inApp}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_500Medium,
    Lora_500Medium_Italic,
    Lexend_400Regular,
    Lexend_700Bold,
  });

  if (!loaded && !error) {
    return null;
  }

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <SubscriptionProvider>
        <ProfileProvider>
          <ScheduleProvider>
            <CalendarsProvider>
              <ClientsProvider>
                <SessionsProvider>
                  <ViewDateProvider>
                    <ToastProvider>
                      <AppStack />
                      <StatusBar style="dark" />
                    </ToastProvider>
                  </ViewDateProvider>
                </SessionsProvider>
              </ClientsProvider>
            </CalendarsProvider>
          </ScheduleProvider>
        </ProfileProvider>
      </SubscriptionProvider>
    </ClerkProvider>
  );
}
