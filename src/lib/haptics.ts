// Gentle physical feedback. Never essential: where haptics aren't available (web, some Android
// phones, iPhones in Low Power Mode), these quietly do nothing.
// Kept calm: a tick when choosing, a soft tap for the main button, and a buzz only when something
// is done or before something can't be undone. Ordinary buttons and links don't buzz.
// On Android, the system's own haptics are used (crisper than vibration, and no permission needed).

import * as Haptics from "expo-haptics";
import { Alert, Platform } from "react-native";

const android = Platform.OS === "android";
const quietly = (run: () => Promise<void>) => {
  run().catch(() => {});
};

/** A light tick when choosing: a wheel passing each time, a tab, a day, a chip, a switch */
export const tick = () =>
  quietly(() =>
    android ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick) : Haptics.selectionAsync(),
  );

/** A switch turning on or off */
export const toggle = (on: boolean) =>
  quietly(() =>
    android
      ? Haptics.performAndroidHapticsAsync(on ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off)
      : Haptics.selectionAsync(),
  );

/** A soft tap for the main action button (the yellow plus) */
export const press = () =>
  quietly(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
  );

/** Something worked, e.g. a session booked, a client added, a link sent */
export const success = () =>
  quietly(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  );

/** Asking before something that can't be undone, e.g. removing a client */
export const warning = () =>
  quietly(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  );

/** Alert.alert with the warning buzz, for confirming something that can't be undone */
export const confirmWithWarning = (...args: Parameters<typeof Alert.alert>) => {
  warning();
  Alert.alert(...args);
};
