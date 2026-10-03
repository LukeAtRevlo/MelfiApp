import { router, useLocalSearchParams } from "expo-router";
import { Mail, MapPin, Phone, Send, Video } from "lucide-react-native";
import { useMemo } from "react";
import { Linking, Text, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { SheetScreen } from "@/components/SheetScreen";
import { clients, nextSessionFor } from "@/data/clients";
import { describeLocation } from "@/data/sessions";
import { describeDay, fromDateKey } from "@/lib/dates";
import { useSessions } from "@/state/sessions";
import { colors, shadows } from "@/theme";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Sheet: one client at a glance, with their next session and how to reach them. */
export default function ClientSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = clients.find((c) => c.id === id);
  const { sessionsForWeek } = useSessions();
  const sessions = useMemo(() => sessionsForWeek(new Date()), [sessionsForWeek]);

  if (!client) {
    return (
      <SheetScreen title="Client not found" footer={<Button label="Close" variant="dark" fullWidth onPress={() => router.back()} />}>
        <Text className="font-body text-body text-ink-soft">This client may have been removed.</Text>
      </SheetScreen>
    );
  }

  const next = nextSessionFor(client, sessions);
  const since = fromDateKey(`${client.since}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const LocationIcon = next?.location.kind === "remote" ? Video : MapPin;

  return (
    <SheetScreen
      title={client.name}
      footer={
        <>
          <Button
            label="Book a session"
            variant="primary"
            fullWidth
            onPress={() => router.push({ pathname: "/book", params: { clientId: client.id } })}
          />
          <Button
            label="Send booking link"
            variant="quiet"
            icon={Send}
            fullWidth
            onPress={() => router.push({ pathname: "/booking-link", params: { clientId: client.id } })}
          />
        </>
      }
    >
      <View className="flex-row items-center gap-lg">
        <Avatar name={client.name} size="lg" />
        <Text className="flex-1 font-body text-body text-ink-muted">
          Client since {since}
          {"\n"}
          {plural(client.sessionsSoFar, "session")} so far
        </Text>
      </View>

      <View className="mt-xl rounded-card bg-white p-lg" style={next ? shadows.card : undefined}>
        <Text className="font-body text-caption text-ink-faint">Next session</Text>
        {next ? (
          <>
            <Text className="mt-xs font-display text-lead text-ink">
              {describeDay(next.date)}, {next.startsAt}
            </Text>
            <View className="mt-xs flex-row items-center gap-xs">
              <LocationIcon color={colors.inkMuted} size={14} strokeWidth={2} />
              <Text className="font-body text-caption text-ink-muted">{describeLocation(next.location)}</Text>
            </View>
          </>
        ) : (
          <Text className="mt-xs font-body text-body text-ink-muted">Nothing booked yet.</Text>
        )}
      </View>

      <Text className="mt-xl font-body text-caption uppercase tracking-wider text-ink-faint">Contact</Text>
      <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<Mail color={colors.inkMuted} size={18} strokeWidth={2} />}
          title={client.email}
          onPress={() => Linking.openURL(`mailto:${client.email}`)}
          accessibilityLabel={`Email ${client.name}, ${client.email}`}
        />
        <ListRow
          leading={<Phone color={colors.inkMuted} size={18} strokeWidth={2} />}
          title={client.phone}
          onPress={() => Linking.openURL(`tel:${client.phone.replace(/\s/g, "")}`)}
          accessibilityLabel={`Call ${client.name}, ${client.phone}`}
          last
        />
      </View>
    </SheetScreen>
  );
}
