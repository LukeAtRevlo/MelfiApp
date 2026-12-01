import { router } from "expo-router";
import { UserPlus } from "lucide-react-native";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { IconButton } from "@/components/IconButton";
import { ListRow } from "@/components/ListRow";
import { SearchField } from "@/components/SearchField";
import { nextSessionFor, weekLoadedFor, type Client, type NextSessionTime } from "@/data/clients";
import { describeDay } from "@/lib/dates";
import { useClients } from "@/state/clients";
import { usePullToRefresh } from "@/state/refresh";
import { useSessions } from "@/state/sessions";
import { colors, space } from "@/theme";

type ClientWithNext = { client: Client; next?: NextSessionTime };

function ClientGroup({ title, items }: { title: string; items: ClientWithNext[] }) {
  if (items.length === 0) return null;

  return (
    <View className="mt-xxl">
      <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">{title}</Text>
      <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
        {items.map(({ client, next }, i) => {
          const when = next ? `${describeDay(next.date)}, ${next.startsAt}` : undefined;
          return (
            <ListRow
              key={client.id}
              title={client.name}
              subtitle={when ?? client.email}
              last={i === items.length - 1}
              onPress={() => router.push(`/client/${client.id}`)}
              accessibilityLabel={`${client.name}, ${when ? `next session ${when}` : "no session booked"}`}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function ClientsScreen() {
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = usePullToRefresh();
  const tabBarInset = useTabBarInset();
  const [query, setQuery] = useState("");
  const { clients, loaded, problem, reload } = useClients();

  // Every loaded session still to come (up to eight weeks ahead), plus the server's next session for
  // anyone booked further ahead than that
  const { upcomingSessions: sessions, weekStatus } = useSessions();
  const withNext = useMemo(() => {
    const isLoaded = weekLoadedFor(weekStatus);
    return clients.map((client) => ({ client, next: nextSessionFor(client, sessions, isLoaded) }));
  }, [clients, sessions, weekStatus]);

  const search = query.trim().toLowerCase();
  const matches = withNext.filter(({ client }) => client.name.toLowerCase().includes(search));

  const comingUp = matches
    .filter((c) => c.next)
    .sort((a, b) => `${a.next!.date} ${a.next!.startsAt}`.localeCompare(`${b.next!.date} ${b.next!.startsAt}`));
  const notBooked = matches.filter((c) => !c.next).sort((a, b) => a.client.name.localeCompare(b.client.name));

  return (
    <View className="flex-1 bg-paper">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // Starts below the status bar, so the pull-to-refresh spinner appears there and not under the notch
        style={{ marginTop: insets.top }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
        contentContainerStyle={{ paddingTop: space.lg, paddingBottom: tabBarInset }}
      >
        <View className="flex-row items-center justify-between gap-md px-xl">
          <View className="flex-1">
            <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Clients</Text>
            <Text className="mt-xs font-display text-title text-ink">
              <Emphasis>{clients.length}</Emphasis> {clients.length === 1 ? "person" : "people"} you support
            </Text>
          </View>
          <IconButton icon={UserPlus} label="Add a client" onPress={() => router.push("/new-client")} />
        </View>

        <View className="mt-xl px-xl">
          <SearchField value={query} onChange={setQuery} placeholder="Search clients" />

          <ClientGroup title="Coming up" items={comingUp} />
          <ClientGroup title="No session booked" items={notBooked} />

          {problem && (
            <View className="mt-xxl rounded-card border border-ink-line bg-white p-lg">
              <Text className="font-body text-body text-ink-soft">{problem}</Text>
              <View className="mt-md">
                <Button label="Try again" variant="quiet" onPress={reload} />
              </View>
            </View>
          )}

          {loaded && !problem && clients.length === 0 && (
            <View className="mt-xxl rounded-card border border-ink-line bg-white p-lg">
              <Text className="font-body text-body text-ink-soft">
                No clients yet. Add the people you see, then book them in or send a booking link.
              </Text>
              <View className="mt-md">
                <Button label="Add a client" variant="quiet" icon={UserPlus} onPress={() => router.push("/new-client")} />
              </View>
            </View>
          )}

          {clients.length > 0 && matches.length === 0 && (
            <Text className="mt-xxl text-center font-body text-body text-ink-muted">
              No one called “{query.trim()}”.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
