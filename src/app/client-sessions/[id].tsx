import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { PastSessionRow } from "@/components/PastSessionRow";
import { useClientHistory } from "@/lib/useClientHistory";
import { useClients } from "@/state/clients";
import { colors, space } from "@/theme";

/**
 * Screen: all of a client's previous sessions, newest first, loading more as you scroll. Opened from
 * "See all previous sessions" on the client sheet (as a modal, so it shows above the sheet).
 */
export default function ClientSessionsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { clientById } = useClients();
  const client = clientById(id);
  const insets = useSafeAreaInsets();
  const { sessions, status, problem, hasMore, loadingMore, loadMore, retry } =
    useClientHistory(id);

  const heading = (
    <Text className="mb-md font-display text-title text-ink">
      {client ? client.name : "Previous sessions"}
    </Text>
  );

  if (status !== "ready") {
    return (
      <View className="flex-1 bg-paper px-xl pt-xl">
        {heading}
        {status === "loading" ? (
          <ActivityIndicator
            color={colors.ink}
            accessibilityLabel="Loading previous sessions"
          />
        ) : (
          <View className="gap-md">
            <Text
              accessibilityLiveRegion="polite"
              className="font-body text-body text-ink-soft"
            >
              {problem}
            </Text>
            <Button label="Try again" variant="quiet" onPress={retry} />
          </View>
        )}
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-paper"
      contentContainerStyle={{
        paddingHorizontal: space.xl,
        paddingTop: space.xl,
        paddingBottom: insets.bottom + space.xl,
      }}
      data={sessions}
      keyExtractor={(s) => s.id}
      ListHeaderComponent={heading}
      renderItem={({ item, index }) => (
        // One bordered list: rounded top on the first row, bottom on the last
        <View
          className={`border-x border-ink-line bg-white ${index === 0 ? "rounded-t-card border-t" : ""} ${
            index === sessions.length - 1 ? "rounded-b-card border-b" : ""
          }`}
        >
          <PastSessionRow session={item} last={index === sessions.length - 1} />
        </View>
      )}
      ListEmptyComponent={
        <Text className="font-body text-body text-ink-muted">
          No previous sessions yet.
        </Text>
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator
            className="mt-lg"
            color={colors.ink}
            accessibilityLabel="Loading more"
          />
        ) : !hasMore && sessions.length > 0 ? (
          <Text className="mt-lg text-center font-body text-caption text-ink-faint"></Text>
        ) : null
      }
    />
  );
}
