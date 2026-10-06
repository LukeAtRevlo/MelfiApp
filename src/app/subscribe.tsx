import { useClerk } from "@clerk/expo";
import { CloudOff } from "lucide-react-native";
import { ActivityIndicator, Text, View } from "react-native";
import RevenueCatUI from "react-native-purchases-ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { TextLink } from "@/components/TextLink";
import { success } from "@/lib/haptics";
import { useSubscription } from "@/state/subscription";
import { colors, space } from "@/theme";

/**
 * Shown after the walkthrough to anyone without melfi (the `melfi_individual` entitlement): RevenueCat's
 * paywall, designed in its dashboard. Subscribing or restoring opens the diary straight away (the root
 * layout's guard switches over). In Expo Go purchases are simulated, so development builds can skip.
 */
export default function SubscribeScreen() {
  const insets = useSafeAreaInsets();
  const { status, apply, check, skipForTesting } = useSubscription();
  const { signOut } = useClerk();

  const footer = (
    <View
      className="flex-row items-center justify-center gap-xl border-t border-ink-line bg-paper px-xl"
      style={{ paddingBottom: insets.bottom + space.sm, paddingTop: space.sm }}
    >
      <TextLink label="Sign out" onPress={() => signOut()} />
      {skipForTesting && <TextLink label="Skip for testing" onPress={skipForTesting} />}
    </View>
  );

  if (status === "failed") {
    return (
      <View className="flex-1 justify-center bg-paper px-xl" style={{ paddingTop: insets.top }}>
        <View className="rounded-card border border-ink-line bg-white p-lg">
          <View className="flex-row items-start gap-md">
            <CloudOff color={colors.ink} size={20} strokeWidth={2} />
            <Text className="flex-1 font-body text-body text-ink">
              We couldn&apos;t check your subscription just now. Check your connection and try again.
            </Text>
          </View>
          <View className="ml-xxxl mt-md">
            <Button label="Try again" variant="quiet" onPress={check} />
          </View>
        </View>
        <View className="absolute bottom-0 left-0 right-0">{footer}</View>
      </View>
    );
  }

  if (status !== "inactive") {
    return (
      <View accessibilityLiveRegion="polite" className="flex-1 items-center justify-center gap-md bg-paper">
        <ActivityIndicator color={colors.ink} />
        <Text className="font-body text-body text-ink-muted">Checking your subscription…</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper">
      <RevenueCatUI.Paywall
        style={{ flex: 1 }}
        options={{ displayCloseButton: false }}
        onPurchaseCompleted={({ customerInfo }) => {
          success();
          apply(customerInfo);
        }}
        onRestoreCompleted={({ customerInfo }) => apply(customerInfo)}
      />
      {footer}
    </View>
  );
}
