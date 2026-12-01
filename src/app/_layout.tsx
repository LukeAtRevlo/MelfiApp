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
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { AppLockGate } from "@/components/AppLockGate";
import { LaunchReveal } from "@/components/LaunchReveal";
import { ToastProvider } from "@/components/Toast";
import { useInApp } from "@/lib/auth";
import { clearRetiredStorage, clearSavedData } from "@/lib/storage";
import { AppLockProvider } from "@/state/appLock";
import { CalendarsProvider, useCalendars } from "@/state/calendars";
import { ClientsProvider } from "@/state/clients";
import { InsightsProvider } from "@/state/insights";
import { ProfileProvider, useProfile } from "@/state/profile";
import { ScheduleProvider, useSchedule } from "@/state/schedule";
import { SessionsProvider } from "@/state/sessions";
import { SubscriptionProvider, useSubscription } from "@/state/subscription";
import { UpdatesProvider } from "@/state/updates";
import { ViewDateProvider } from "@/state/viewDate";
import { colors, fonts, fontSizes, radii } from "@/theme";

SplashScreen.preventAutoHideAsync();
// The phone's splash goes straight away: LaunchReveal has drawn the same yellow splash on top, and
// that one slides away into the app (a fade here would just blend two identical screens)
SplashScreen.setOptions({ fade: false });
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

/**
 * Full-screen forms that slide up, with Cancel (or Close, for ones that only show things) in the header
 * since iOS shows no back button there.
 * The title is centred on Android too: there it would otherwise sit right up against Cancel.
 */
const form = (title: string, close = "Cancel") => ({
  presentation: "modal" as const,
  title,
  headerTitleAlign: "center" as const,
  headerLeft: () => (
    <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={12} className="min-h-11 justify-center pr-lg">
      <Text className="font-body text-body text-ink">{close}</Text>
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
  // Signed out, however it happened: nothing from that account stays on this phone
  const wasSignedIn = useRef(auth.isSignedIn);
  useEffect(() => {
    if (!auth.isLoaded) return;
    if (wasSignedIn.current && !auth.isSignedIn) void clearSavedData();
    wasSignedIn.current = auth.isSignedIn;
  }, [auth.isLoaded, auth.isSignedIn]);
  const inApp = useInApp();
  const profile = useProfile();
  const schedule = useSchedule();
  const calendars = useCalendars();
  const subscription = useSubscription();
  // Screens move as DESIGN.md describes; with Reduce Motion on they just appear, like the tabs
  const reduceMotion = useReducedMotion();
  const motion = (animation: "ios_from_right" | "slide_from_bottom" | "fade") => (reduceMotion ? "none" : animation);
  // At start-up, also wait to know whether they're subscribed, so a subscriber never glimpses the paywall
  const ready =
    auth.isLoaded &&
    profile.ready &&
    schedule.ready &&
    calendars.ready &&
    (!auth.isSignedIn || subscription.status !== "checking");
  // Signed in without a trial or subscription: the paywall, straight after signing in, so the trial covers
  // setting up (the server won't save the walkthrough's answers without one). While it's still being
  // checked, someone new carries on with the walkthrough and a returning therapist sees the paywall's
  // "checking" state.
  const subscribed = subscription.status === "active";
  const signedIn = !!auth.isSignedIn;
  const checking = subscription.status === "checking";
  const needsPaywall = signedIn && !subscribed && (inApp || !checking);
  const inWalkthrough = !signedIn || (!inApp && !needsPaywall);

  // Wait only once, behind the splash screen. Later loads (after signing in, say) happen with the
  // screens in place: unmounting the navigator then would send someone back to the start of sign-up.
  const [started, setStarted] = useState(false);
  if (ready && !started) setStarted(true);
  // The opening animation: once per launch, over the first screen
  const [revealing, setRevealing] = useState(true);
  const revealed = useCallback(() => setRevealing(false), []);

  useEffect(() => {
    if (started) SplashScreen.hideAsync();
  }, [started]);

  if (!started) return null;

  return (
    <>
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: fonts.display, fontSize: fontSizes.body },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.paper },
        // Pages slide in from the right, the iPhone way on Android too, so both feel the same
        animation: motion("ios_from_right"),
      }}
    >
      {/* Moving between signed out, the paywall and the app cross-fades: it's a change of place, not a step forward */}
      <Stack.Protected guard={inApp && subscribed}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: motion("fade") }} />

        <Stack.Screen name="settings/index" options={{ title: "Settings" }} />
        <Stack.Screen name="updates" options={{ title: "Updates" }} />
        <Stack.Screen name="settings/calendars" options={{ title: "Calendars" }} />
        <Stack.Screen name="settings/profile" options={{ title: "Profile" }} />
        <Stack.Screen name="settings/app-lock" options={{ title: "App lock" }} />
        <Stack.Screen name="app-lock-prompt" options={sheet} />

        <Stack.Screen name="day/[day]" options={sheet} />
        <Stack.Screen name="date/[date]" options={sheet} />
        <Stack.Screen name="pick-date" options={sheet} />
        <Stack.Screen name="go-to-date" options={sheet} />
        {/* No swipe-to-dismiss here, so dragging a time wheel can't close the sheet */}
        <Stack.Screen name="hours" options={{ ...sheet, gestureEnabled: false }} />
        <Stack.Screen name="daily-limit" options={sheet} />
        <Stack.Screen name="buffer" options={sheet} />
        {/* No swipe-to-dismiss here either: the length is a wheel */}
        <Stack.Screen name="session-type/[id]" options={{ ...sheet, gestureEnabled: false }} />
        <Stack.Screen name="cancellation" options={sheet} />
        <Stack.Screen name="minimum-notice" options={sheet} />
        <Stack.Screen name="place/[id]" options={sheet} />
        <Stack.Screen name="new-session" options={sheet} />
        {/* Forms slide up from the bottom, as iOS modals do, on Android too */}
        <Stack.Screen name="book" options={{ ...form("Book a session"), animation: motion("slide_from_bottom") }} />
        <Stack.Screen name="booking-link" options={{ ...form("Send a booking link"), animation: motion("slide_from_bottom") }} />
        <Stack.Screen name="free-times" options={{ ...form("Free times"), animation: motion("slide_from_bottom") }} />
        <Stack.Screen name="client/[id]" options={sheet} />
        {/* A modal, so it shows above the client sheet it's opened from */}
        <Stack.Screen
          name="client-sessions/[id]"
          options={{ ...form("Previous sessions", "Close"), animation: motion("slide_from_bottom") }}
        />
        <Stack.Screen name="session/[id]" options={sheet} />
        <Stack.Screen name="new-client" options={sheet} />
        <Stack.Screen name="connect/[provider]" options={sheet} />
      </Stack.Protected>

      <Stack.Protected guard={needsPaywall}>
        <Stack.Screen name="subscribe" options={{ headerShown: false, gestureEnabled: false, animation: motion("fade") }} />
      </Stack.Protected>

      <Stack.Protected guard={inWalkthrough}>
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: motion("fade") }} />
      </Stack.Protected>
    </Stack>
    {revealing && <LaunchReveal onDone={revealed} />}
    </>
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
                    <InsightsProvider>
                      <UpdatesProvider>
                        <AppLockProvider>
                          <ToastProvider>
                            <AppStack />
                            {/* Above everything: the lock screen and the app switcher's cover */}
                            <AppLockGate />
                            <StatusBar style="dark" />
                          </ToastProvider>
                        </AppLockProvider>
                      </UpdatesProvider>
                    </InsightsProvider>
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
