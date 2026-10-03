import { router } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";

import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { ToggleRow } from "@/components/ToggleRow";
import { PROVIDERS, PROVIDER_NAMES, useCalendars } from "@/state/calendars";
import { colors, space } from "@/theme";

function SectionLabel({ children }: { children: string }) {
  return <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">{children}</Text>;
}

/** Settings → Calendars: connected calendars, what each one does, and whether names go into events. */
export default function CalendarsScreen() {
  const { connections, updateConnection, disconnect, includeClientNames, setIncludeClientNames } = useCalendars();
  const notConnected = PROVIDERS.filter((p) => !connections.some((c) => c.provider === p));

  return (
    <ScrollView className="flex-1 bg-paper" contentContainerStyle={{ padding: space.xl, paddingBottom: space.huge }}>
      <Text className="font-body text-body text-ink-soft">
        Connect the calendars you already use. melfi keeps their busy times free, and can add your sessions to them.
      </Text>

      {connections.length > 0 && <SectionLabel>Connected</SectionLabel>}
      <View className="gap-md">
        {connections.map((connection) => {
          const name = PROVIDER_NAMES[connection.provider];
          return (
            <View key={connection.provider} className="overflow-hidden rounded-card border border-ink-line bg-white">
              <View className="flex-row items-center gap-md border-b border-ink-line px-lg py-md">
                <CalendarDays color={colors.ink} size={20} strokeWidth={2} />
                <Text className="flex-1 font-body-bold text-body text-ink">{name.full}</Text>
                <Badge label="Synced" />
              </View>
              <ToggleRow
                title="Keep these busy times free"
                caption="Events here stop sessions being booked over them."
                value={connection.blockAvailability}
                onChange={(blockAvailability) => updateConnection(connection.provider, { blockAvailability })}
              />
              <ToggleRow
                title="Add melfi sessions here"
                caption={`Your sessions appear in ${name.short}.`}
                value={connection.addSessions}
                onChange={(addSessions) => updateConnection(connection.provider, { addSessions })}
              />
              <View className="px-lg py-md">
                <Button label="Disconnect" variant="quiet" onPress={() => disconnect(connection.provider)} />
              </View>
            </View>
          );
        })}
      </View>

      {notConnected.length > 0 && (
        <>
          <SectionLabel>{connections.length ? "Add another" : "Connect a calendar"}</SectionLabel>
          <View className="overflow-hidden rounded-card border border-ink-line bg-white">
            {notConnected.map((provider, i) => (
              <ListRow
                key={provider}
                leading={<CalendarDays color={colors.inkMuted} size={20} strokeWidth={2} />}
                title={PROVIDER_NAMES[provider].full}
                subtitle="Not connected"
                onPress={() => router.push(`/connect/${provider}`)}
                last={i === notConnected.length - 1}
              />
            ))}
          </View>
        </>
      )}

      <SectionLabel>Privacy</SectionLabel>
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title="Show client names in events"
          caption={
            includeClientNames
              ? "Sessions appear with the client's name. Anyone who can see your calendar will see it."
              : "Sessions appear as “melfi session”. Calendars are often shared and shown on lock screens."
          }
          value={includeClientNames}
          onChange={setIncludeClientNames}
          last
        />
      </View>
    </ScrollView>
  );
}
