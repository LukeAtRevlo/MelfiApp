import { router, useLocalSearchParams } from "expo-router";
import { History, Mail, MapPin, Phone, Send, Video } from "lucide-react-native";
import { useState } from "react";
import { Linking, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { SheetScreen } from "@/components/SheetScreen";
import { ApiError } from "@/api/client";
import { nextSessionFor, weekLoadedFor } from "@/data/clients";
import { describeLocation } from "@/data/sessions";
import { describeDay } from "@/lib/dates";
import { confirmWithWarning } from "@/lib/haptics";
import { useClients } from "@/state/clients";
import { useSessions } from "@/state/sessions";
import { colors, shadows } from "@/theme";

/** Sheet: one client at a glance, with their next session, previous ones and how to reach them. */
export default function ClientSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { clientById, eraseClient } = useClients();
  const client = clientById(id);
  const [problem, setProblem] = useState<string>();
  // Every loaded session still to come (up to eight weeks ahead), plus the server's next session if
  // they're booked further ahead than that
  const { upcomingSessions: sessions, weekStatus } = useSessions();

  if (!client) {
    return (
      <SheetScreen title="Client not found" footer={<Button label="Close" variant="dark" fullWidth onPress={() => router.back()} />}>
        <Text className="font-body text-body text-ink-soft">This client may have been removed.</Text>
      </SheetScreen>
    );
  }

  const next = nextSessionFor(client, sessions, weekLoadedFor(weekStatus));
  // The place is known when it's in the diary; one further ahead (from the server) shows just the time
  const nextInDiary = next && sessions.find(
    (s) => s.clientId === client.id && s.date === next.date && s.startsAt === next.startsAt,
  );

  // Permanent (UK GDPR erasure), so always asked first
  const confirmErase = () =>
    confirmWithWarning(
      `Remove ${client.firstName}?`,
      "This permanently erases their details and all their sessions. It can't be undone.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () =>
            eraseClient(client.id)
              .then(() => router.back())
              .catch((e: unknown) =>
                setProblem(e instanceof ApiError ? e.message : "We couldn't remove this client. Please try again."),
              ),
        },
      ],
    );
  const LocationIcon = nextInDiary?.location.kind === "remote" ? Video : MapPin;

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
      <View className="rounded-card bg-white p-lg" style={next ? shadows.card : undefined}>
        <Text className="font-body text-caption text-ink-faint">Next session</Text>
        {next ? (
          <>
            <Text className="mt-xs font-display text-lead text-ink">
              {describeDay(next.date)}, {next.startsAt}
            </Text>
            {nextInDiary && (
              <View className="mt-xs flex-row items-center gap-xs">
                <LocationIcon color={colors.inkMuted} size={14} strokeWidth={2} />
                <Text className="font-body text-caption text-ink-muted">{describeLocation(nextInDiary.location)}</Text>
              </View>
            )}
          </>
        ) : (
          <Text className="mt-xs font-body text-body text-ink-muted">Nothing booked yet.</Text>
        )}
      </View>

      {/* Their whole history, on its own screen */}
      <View className="mt-lg overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<History color={colors.inkMuted} size={18} strokeWidth={2} />}
          title="Previous sessions"
          onPress={() => router.push({ pathname: "/client-sessions/[id]", params: { id: client.id } })}
          accessibilityLabel={`Previous sessions with ${client.name}`}
          last
        />
      </View>

      <Text className="mt-xl font-body text-caption uppercase tracking-wider text-ink-faint">Contact</Text>
      <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<Mail color={colors.inkMuted} size={18} strokeWidth={2} />}
          title={client.email}
          onPress={() => Linking.openURL(`mailto:${client.email}`)}
          accessibilityLabel={`Email ${client.name}, ${client.email}`}
          last={!client.phone}
        />
        {client.phone && (
          <ListRow
            leading={<Phone color={colors.inkMuted} size={18} strokeWidth={2} />}
            title={client.phone}
            onPress={() => Linking.openURL(`tel:${client.phone!.replace(/\s/g, "")}`)}
            accessibilityLabel={`Call ${client.name}, ${client.phone}`}
            last
          />
        )}
      </View>

      <View className="mt-xl gap-sm">
        <Button
          label="Edit details"
          variant="quiet"
          fullWidth
          onPress={() => router.push({ pathname: "/new-client", params: { id: client.id } })}
        />
        <Button label="Remove client" variant="quiet" fullWidth onPress={confirmErase} />
        {problem && (
          <Text accessibilityLiveRegion="polite" className="mt-sm text-center font-body-bold text-caption text-ink">
            {problem}
          </Text>
        )}
      </View>
    </SheetScreen>
  );
}
