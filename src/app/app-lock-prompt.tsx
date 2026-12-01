import { router } from "expo-router";
import { Lock } from "lucide-react-native";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { SheetScreen } from "@/components/SheetScreen";
import { success } from "@/lib/haptics";
import { useAppLock } from "@/state/appLock";
import { colors } from "@/theme";

/**
 * Sheet: "Lock melfi with Face ID?" (SH-25). Asked once, after setting up; never again, whatever the
 * answer. Calm: "Not now" is as big as "Turn on".
 */
export default function AppLockPromptSheet() {
  const { method, enable, markAsked } = useAppLock();
  const name = method.name.replace(/^your /, "");

  // Seeing it counts as asked, even if it's swiped away
  useEffect(() => {
    markAsked();
  }, [markAsked]);

  const turnOn = async () => {
    if (await enable()) {
      success();
      router.back();
    }
  };

  return (
    <SheetScreen
      title=""
      footer={
        <>
          <Button label={`Turn on ${name}`} variant="dark" fullWidth onPress={() => void turnOn()} />
          <Button label="Not now" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <View className="items-center">
        <View className="items-center justify-center rounded-pill bg-yellow" style={{ width: 64, height: 64 }}>
          <Lock color={colors.ink} size={28} strokeWidth={1.75} />
        </View>
        <Text accessibilityRole="header" className="mt-lg text-center font-display text-title text-ink">
          Lock melfi with <Emphasis>{name}</Emphasis>?
        </Text>
        <Text className="mt-sm text-center font-body text-body text-ink-soft">
          {"If someone else picks up your phone, your clients' names and sessions stay private. You can change this any time in Settings."}
        </Text>
      </View>
    </SheetScreen>
  );
}
