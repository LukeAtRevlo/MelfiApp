// Gentle physical feedback. Never essential: where haptics aren't available (web, some Android
// phones), these quietly do nothing.

import * as Haptics from "expo-haptics";

/** A light tick, e.g. a wheel passing each time */
export const tick = () => {
  Haptics.selectionAsync().catch(() => {});
};

/** Something worked, e.g. a session booked */
export const success = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};
