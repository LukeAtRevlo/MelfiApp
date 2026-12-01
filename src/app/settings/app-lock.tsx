import { EyeOff } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";

import { OptionList } from "@/components/OptionList";
import { ToggleRow } from "@/components/ToggleRow";
import { tick } from "@/lib/haptics";
import { useAppLock, type LockAfter } from "@/state/appLock";
import { colors, space } from "@/theme";

const LOCK_AFTER: readonly LockAfter[] = [0, 60, 300];
const describeLockAfter = (seconds: LockAfter) =>
  seconds === 0 ? "Straight away" : seconds === 60 ? "After 1 minute" : "After 5 minutes";

/** Screen: Settings › App lock (SH-24). Face ID, fingerprint or the phone's passcode, before melfi opens. */
export default function AppLockScreen() {
  const { enabled, lockAfterSeconds, method, enable, disable, setLockAfter } = useAppLock();
  const title = `Lock melfi with ${method.available ? method.name.replace(/^your /, "") : "Face ID"}`;
  const caption = method.available
    ? `Asks for ${method.name} when melfi opens, so no one else can see your clients.${
        /passcode|screen lock/.test(method.name) ? "" : " Your phone's passcode works too."
      }`
    : "Set up a passcode, Face ID or fingerprint on your phone first, then come back here.";

  return (
    <ScrollView className="flex-1 bg-paper" contentContainerStyle={{ padding: space.xl }}>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title={title}
          caption={caption}
          value={enabled}
          // Turning it on checks it works first; turning it off is just a tap
          onChange={(on) => (on ? void enable() : disable())}
          last
        />
      </View>

      {enabled && (
        <>
          <Text accessibilityRole="header" className="mb-sm mt-xxl font-body-bold text-body text-ink">
            Lock after
          </Text>
          <OptionList
            options={LOCK_AFTER}
            value={lockAfterSeconds}
            onChange={(seconds) => {
              tick();
              setLockAfter(seconds);
            }}
            describe={describeLockAfter}
          />
          <Text className="mt-sm font-body text-caption text-ink-muted">
            How long melfi can be in the background before it asks again.
          </Text>
        </>
      )}

      <View className="mt-xxl flex-row items-start gap-md">
        <EyeOff color={colors.inkMuted} size={18} strokeWidth={2} />
        <Text className="flex-1 font-body text-caption text-ink-muted">
          melfi always hides itself in the app switcher, whether the lock is on or not.
        </Text>
      </View>
    </ScrollView>
  );
}
