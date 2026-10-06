import { useClerk, useUser } from "@clerk/expo";
import { router } from "expo-router";
import { CalendarDays, CreditCard, FileText, LogOut, RotateCcw, ShieldCheck, UserRound } from "lucide-react-native";
import { Linking, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { useToast } from "@/components/Toast";
import { ToggleRow } from "@/components/ToggleRow";
import { useAccountOnboarded } from "@/lib/auth";
import { PRIVACY_URL, TERMS_URL } from "@/lib/links";
import { describeConnected, useCalendars } from "@/state/calendars";
import { useProfile } from "@/state/profile";
import {
  describeSource,
  useSubscription,
  type SubscriptionDetails,
  type SubscriptionSource,
} from "@/state/subscription";
import { colors, space } from "@/theme";

const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** The most useful thing to know about their subscription, most urgent first */
function describeSubscription(source?: SubscriptionSource, details?: SubscriptionDetails) {
  if (details?.billingIssue) return "There's a problem with your payment. Tap to update it.";
  const when = details?.expiresAt
    ? details.isTrial
      ? `Free trial until ${longDate(details.expiresAt)}`
      : details.willRenew
        ? `Renews ${longDate(details.expiresAt)}`
        : `Ends on ${longDate(details.expiresAt)}`
    : undefined;
  const through = source ? `Through ${describeSource(source)}` : undefined;
  return [when, through].filter(Boolean).join(" · ") || "Change plan, cancel or get help";
}

export default function SettingsScreen() {
  const { connections } = useCalendars();
  const { displayName, showInsights, updateProfile } = useProfile();
  const { signOut } = useClerk();
  const { manage, restore, source: subscriptionSource, details: subscriptionDetails } = useSubscription();
  const showToast = useToast();
  const { user } = useUser();
  const { setOnboarded } = useAccountOnboarded();
  const email = user?.primaryEmailAddress?.emailAddress;

  return (
    <ScrollView className="flex-1 bg-paper" contentContainerStyle={{ padding: space.xl }}>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<UserRound color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Profile"
          subtitle={displayName || "Add your display name"}
          onPress={() => router.push("/settings/profile")}
        />
        <ListRow
          leading={<CalendarDays color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Calendars"
          subtitle={connections.length ? `${describeConnected(connections)} · Synced` : "Not connected"}
          onPress={() => router.push("/settings/calendars")}
          last
        />
      </View>

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Insights</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title="Show insights"
          caption="Gentle look-aheads on Today, written from your schedule totals only. Client details are never used."
          value={showInsights}
          onChange={(value) => updateProfile({ showInsights: value })}
          last
        />
      </View>

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">About</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<FileText color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Terms of use"
          onPress={() => Linking.openURL(TERMS_URL)}
        />
        <ListRow
          leading={<ShieldCheck color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Privacy policy"
          onPress={() => Linking.openURL(PRIVACY_URL)}
          last
        />
      </View>

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Account</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<CreditCard color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Subscription"
          subtitle={describeSubscription(subscriptionSource, subscriptionDetails)}
          onPress={() =>
            manage().catch(() =>
              showToast({ message: "We couldn't open your subscription here. You can manage it where you subscribed." }),
            )
          }
        />
        <ListRow
          leading={<RotateCcw color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Restore purchases"
          subtitle="Bought melfi on another device? Bring it here."
          onPress={() =>
            restore()
              .then((unlocked) =>
                showToast({ message: unlocked ? "Your subscription is restored." : "We couldn't find a subscription to restore." }),
              )
              .catch(() => showToast({ message: "We couldn't restore purchases. Please try again." }))
          }
        />
        <ListRow
          leading={<LogOut color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Sign out"
          subtitle={email || undefined}
          // Your diary stays on this device for next time
          onPress={() => signOut()}
          last
        />
      </View>

      {/* Development builds only: replay the first-run walkthrough without reinstalling */}
      {__DEV__ && (
        <View className="mt-xxl">
          <Text className="mb-md font-body text-caption uppercase tracking-wider text-ink-faint">For testing</Text>
          <Button label="Show the walkthrough again" variant="quiet" onPress={() => {
              updateProfile({ onboarded: false });
              setOnboarded(false).catch(() => {});
            }} />
        </View>
      )}
    </ScrollView>
  );
}
