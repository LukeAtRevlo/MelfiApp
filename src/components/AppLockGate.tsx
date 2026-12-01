import { useClerk } from "@clerk/expo";
import { router } from "expo-router";
import { Fingerprint, Lock, ScanFace } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { Logo } from "@/components/Logo";
import { TextLink } from "@/components/TextLink";
import { useInApp } from "@/lib/auth";
import { useAppLock } from "@/state/appLock";
import { colors, space } from "@/theme";

const wordmark = require("../../assets/splash-icon-yellow.png");

/**
 * APP-29: the yellow splash, covering melfi whenever it isn't in front, so the app switcher shows no
 * client names. Exactly the splash (same image and size), so opening melfi looks like one moment.
 */
export function PrivacyCover() {
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.yellow, zIndex: 1000, elevation: 1000 }]}
      className="items-center justify-center"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={wordmark} style={{ width: 200, height: 200 }} resizeMode="contain" />
    </View>
  );
}

/** APP-28: melfi is locked. The phone's prompt appears by itself; the button is there if it's dismissed */
function LockScreen() {
  const insets = useSafeAreaInsets();
  const { signOut } = useClerk();
  const { unlock, method, covered } = useAppLock();
  const Icon = /face/i.test(method.name) ? ScanFace : /passcode|screen lock/.test(method.name) ? Lock : Fingerprint;

  // Ask straight away, once each time it locks, and only while melfi is in front
  const asked = useRef(false);
  useEffect(() => {
    if (covered || asked.current) return;
    asked.current = true;
    void unlock();
  }, [covered, unlock]);

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { zIndex: 999, elevation: 999, paddingTop: insets.top + 120, paddingBottom: insets.bottom + space.xxl },
      ]}
      className="items-center bg-paper px-xxl"
      accessibilityViewIsModal
    >
      <Logo size={40} />
      <View className="mt-huge items-center justify-center rounded-pill bg-yellow" style={{ width: 72, height: 72 }}>
        <Icon color={colors.ink} size={32} strokeWidth={1.75} />
      </View>
      <Text accessibilityRole="header" className="mt-xxl text-center font-display text-title text-ink">
        melfi is <Emphasis>locked</Emphasis>
      </Text>
      <Text className="mt-sm text-center font-body text-body text-ink-soft">{"So your clients' details stay private."}</Text>

      <View className="mt-auto w-full items-center gap-sm">
        <Button label={`Unlock with ${method.name.replace(/^your /, "")}`} variant="dark" fullWidth onPress={() => void unlock()} />
        <TextLink label="Sign out instead" onPress={() => void signOut()} accessibilityHint="You can sign in again with your email" />
      </View>
    </View>
  );
}

/**
 * Sits above the whole app (in the root layout). Locked: closes any open sheets (which would otherwise
 * sit above everything) and shows the lock screen. Not in front, or the lock setting still loading:
 * the yellow cover. Only once signed in and set up: the walkthrough has nothing private to hide.
 */
export function AppLockGate() {
  const inApp = useInApp();
  const { ready, locked, covered } = useAppLock();
  const showLock = inApp && locked;

  useEffect(() => {
    if (!showLock) return;
    try {
      if (router.canDismiss()) router.dismissAll();
    } catch {
      // Navigation isn't ready yet (melfi is just starting): nothing is open to close
    }
  }, [showLock]);

  // The lock screen stays mounted under the cover (the Face ID prompt briefly covers melfi), so it doesn't
  // ask again by itself when the prompt is cancelled
  return (
    <>
      {showLock && <LockScreen />}
      {(covered || (inApp && !ready)) && <PrivacyCover />}
    </>
  );
}
