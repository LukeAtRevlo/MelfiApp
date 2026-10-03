import { useClerk, useUser } from "@clerk/expo";
import { router } from "expo-router";
import { CalendarDays, LogOut, UserRound } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { ToggleRow } from "@/components/ToggleRow";
import { useAccountOnboarded } from "@/lib/auth";
import { describeConnected, useCalendars } from "@/state/calendars";
import { useProfile } from "@/state/profile";
import { colors, space } from "@/theme";

export default function SettingsScreen() {
  const { connections } = useCalendars();
  const { displayName, showInsights, updateProfile } = useProfile();
  const { signOut } = useClerk();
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

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Account</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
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
