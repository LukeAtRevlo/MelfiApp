import { useClerk, useUser } from "@clerk/expo";
import { router } from "expo-router";
import { CalendarClock, CalendarDays, Clock, MapPin, LogOut, Timer, UserRound } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { ToggleRow } from "@/components/ToggleRow";
import { describeCancellation, describePlaces, describeSessionTypes } from "@/data/schedule";
import { describeConnected, useCalendars } from "@/state/calendars";
import { useAccountOnboarded } from "@/lib/auth";
import { useProfile } from "@/state/profile";
import { useSchedule } from "@/state/schedule";
import { colors, space } from "@/theme";

export default function SettingsScreen() {
  const { connections } = useCalendars();
  const { displayName, showInsights, updateProfile } = useProfile();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { setOnboarded } = useAccountOnboarded();
  const email = user?.primaryEmailAddress?.emailAddress;
  const { schedule } = useSchedule();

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
        />
        <ListRow
          leading={<Clock color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Working hours"
          subtitle="Hours, daily limit and buffer"
          onPress={() => router.navigate("/schedule")}
          last
        />
      </View>

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Booking</Text>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<Timer color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Session types"
          subtitle={describeSessionTypes(schedule.sessionTypes)}
          onPress={() => router.push("/session-types")}
        />
        <ListRow
          leading={<MapPin color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Places"
          subtitle={describePlaces(schedule.places)}
          onPress={() => router.push("/places")}
        />
        <ListRow
          leading={<CalendarClock color={colors.inkMuted} size={20} strokeWidth={2} />}
          title="Cancellation notice"
          subtitle={describeCancellation(schedule.cancellationHours)}
          onPress={() => router.push("/cancellation")}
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
