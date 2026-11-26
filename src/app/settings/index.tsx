import { useClerk, useUser } from "@clerk/expo";
import { router } from "expo-router";
import {
  CalendarDays,
  CreditCard,
  FileText,
  LifeBuoy,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react-native";
import { Alert, Linking, ScrollView, Text, View } from "react-native";

import { ApiError, useApi } from "@/api/client";
import { deleteMe } from "@/api/me";
import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { useToast } from "@/components/Toast";
import { ToggleRow } from "@/components/ToggleRow";
import { CALENDAR_SYNC_ENABLED } from "@/lib/features";
import { useAccountOnboarded } from "@/lib/auth";
import { PRIVACY_URL, SUPPORT_EMAIL, SUPPORT_MAILTO, TERMS_URL } from "@/lib/links";
import { clearSavedData } from "@/lib/storage";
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
/** "3 days left in your free trial", "Last day of your free trial" */
function trialDaysLeft(expiresAt: string) {
  const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000);
  if (days <= 1) return "Last day of your free trial";
  return `${days} days left in your free trial`;
}

function describeSubscription(source?: SubscriptionSource, details?: SubscriptionDetails) {
  if (details?.billingIssue) return "There's a problem with your payment. Tap to update it.";
  const when = details?.expiresAt
    ? details.isTrial
      ? trialDaysLeft(details.expiresAt)
      : details.willRenew
        ? `Renews ${longDate(details.expiresAt)}`
        : `Ends on ${longDate(details.expiresAt)}`
    : undefined;
  const through = source ? `Through ${describeSource(source)}` : undefined;
  return [when, through].filter(Boolean).join(" · ") || "Change plan, cancel or get help";
}

export default function SettingsScreen() {
  const { connections } = useCalendars();
  const { displayName, showInsights, emailOnBooking, updateProfile } = useProfile();
  const { signOut } = useClerk();
  const api = useApi();

  // Apple requires a way to delete the account in the app. Permanent, so asked once, plainly; a store
  // subscription has to be cancelled separately, which the stores ask apps to say
  const confirmDeleteAccount = () =>
    Alert.alert(
      "Delete your melfi account?",
      "This permanently erases your account, your clients and all their sessions. It can't be undone.\n\n" +
        "If you subscribe through the App Store or Google Play, please cancel there too: deleting your account " +
        "doesn't stop the subscription.",
      [
        { text: "Keep my account", style: "cancel" },
        { text: "Delete account", style: "destructive", onPress: deleteAccount },
      ],
    );

  const deleteAccount = async () => {
    try {
      await deleteMe(api);
    } catch (e) {
      const notYet = e instanceof ApiError && (e.status === 404 || e.status === 405);
      Alert.alert(
        notYet ? "Not available in the app yet" : "Your account wasn't deleted",
        notYet
          ? "Deleting your account isn't available in the app just yet. Nothing has been deleted."
          : e instanceof ApiError
            ? e.message
            : "Something went wrong. Please try again.",
      );
      return;
    }
    // Gone on the server: clear this phone too, then sign out
    await clearSavedData();
    await signOut();
    showToast({ message: "Your account has been deleted." });
  };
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
          last={!CALENDAR_SYNC_ENABLED}
        />
        {CALENDAR_SYNC_ENABLED && (
          <ListRow
            leading={<CalendarDays color={colors.inkMuted} size={20} strokeWidth={2} />}
            title="Calendars"
            subtitle={connections.length ? `${describeConnected(connections)} · Synced` : "Not connected"}
            onPress={() => router.push("/settings/calendars")}
            last
          />
        )}
      </View>

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Insights</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title="AI-written summaries"
          caption="On Insights, a short summary written from your schedule totals only. Client details are never used. When off, melfi's own plain summary shows instead."
          value={showInsights}
          onChange={(value) => updateProfile({ showInsights: value })}
          last
        />
      </View>

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Emails</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title="Email me when a client books"
          caption="When a client books through a link. Their name stays out of the subject, so it won't show on your lock screen."
          value={emailOnBooking}
          onChange={(value) => updateProfile({ emailOnBooking: value })}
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
        />
        <ListRow
          leading={<LifeBuoy color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Help and support"
          subtitle={SUPPORT_EMAIL}
          onPress={() =>
            Linking.openURL(SUPPORT_MAILTO).catch(() =>
              showToast({ message: `No email app is set up. You can write to ${SUPPORT_EMAIL}.` }),
            )
          }
          accessibilityLabel={`Help and support, email ${SUPPORT_EMAIL}`}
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
        />
        <ListRow
          leading={<Trash2 color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Delete account"
          subtitle="Permanently erase your account and clients"
          onPress={confirmDeleteAccount}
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
