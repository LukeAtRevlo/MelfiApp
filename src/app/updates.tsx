import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useToast } from "@/components/Toast";
import { describeDay, formatTime, toDateKey } from "@/lib/dates";
import { filterUpdates, groupUpdates, type UpdateEntry, type UpdateFilter } from "@/lib/updatesView";
import { useClients } from "@/state/clients";
import { useSubscription } from "@/state/subscription";
import { useUpdates } from "@/state/updates";
import { useViewDate } from "@/state/viewDate";
import { colors, space } from "@/theme";

const FILTERS: { value: UpdateFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "needs-you", label: "Needs you" },
  { value: "bookings", label: "Bookings" },
  { value: "links", label: "Links" },
];

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** "Today at 10:00", "Thursday 3 December at 10:00" */
const sessionWhen = (iso: string) => {
  const d = new Date(iso);
  return `${describeDay(toDateKey(d))} at ${formatTime(minutesOf(d))}`;
};

/** When it happened, beside the row: "9:12" today or yesterday, otherwise "Thu 26 Nov" */
const happenedWhen = (iso: string, now: Date) => {
  const d = new Date(iso);
  const yesterday = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const day = toDateKey(d);
  return day === toDateKey(now) || day === yesterday
    ? formatTime(minutesOf(d))
    : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

type RowAction = { label: string; onPress: () => void };

type RowProps = {
  title: string;
  detail: string;
  when?: string;
  unread: boolean;
  onPress?: () => void;
  actions?: RowAction[];
};

/** One update: a dot and a bold title while it's new, the detail below, buttons when there's something to do */
function UpdateRow({ title, detail, when, unread, onPress, actions = [] }: RowProps) {
  return (
    <View className="flex-row gap-sm border-b border-ink-line py-md">
      <View className={`mt-sm h-2 w-2 rounded-pill ${unread ? "bg-ink" : "bg-transparent"}`} />
      <View className="flex-1">
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole={onPress ? "button" : undefined}
          accessibilityLabel={`${unread ? "New: " : ""}${title}. ${detail}${when ? `. ${when}` : ""}`}
          className="flex-row gap-sm active:opacity-60"
        >
          <View className="flex-1">
            <Text className={`text-body text-ink ${unread ? "font-body-bold" : "font-body"}`}>{title}</Text>
            <Text className="font-body text-caption text-ink-soft">{detail}</Text>
          </View>
          {when ? <Text className="font-body text-caption text-ink-muted">{when}</Text> : null}
        </Pressable>
        {actions.length > 0 && (
          <View className="mt-sm flex-row flex-wrap gap-sm">
            {actions.map((action, i) => (
              <Button key={action.label} label={action.label} variant={i === 0 ? "dark" : "quiet"} onPress={action.onPress} />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

/** Screen: Updates (APP-27). What needs you, then what happened lately. Opened from the bell or the card on Today. */
export default function UpdatesScreen() {
  const insets = useSafeAreaInsets();
  const showToast = useToast();
  const { clientById } = useClients();
  const { manage } = useSubscription();
  const { setViewDate } = useViewDate();
  const { status, problem, entries, isUnread, markAllSeen, dismiss, reload } = useUpdates();
  const [filter, setFilter] = useState<UpdateFilter>("all");
  const [refreshing, setRefreshing] = useState(false);
  // What was new when the screen opened keeps its dot while it's open, even though it now counts as seen
  const [newOnOpen, setNewOnOpen] = useState<ReadonlySet<string>>(new Set());

  const latest = useRef({ entries, isUnread, markAllSeen, reload });
  useEffect(() => {
    latest.current = { entries, isUnread, markAllSeen, reload };
  });
  useFocusEffect(
    useCallback(() => {
      const { entries: now, isUnread: unread, markAllSeen: seeAll, reload: load } = latest.current;
      setNewOnOpen(new Set(now.filter((e) => unread(e.key)).map((e) => e.key)));
      seeAll();
      void load();
    }, []),
  );
  // Anything that arrives while the screen is open is seen too
  useEffect(() => {
    if (status === "loaded") markAllSeen();
  }, [status, markAllSeen]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  };

  // Names come from the client list on this phone; the server only ever sends ids
  const nameOf = (clientId: string) => clientById(clientId)?.name ?? "A client";
  const now = new Date();

  const keep = (id: string) =>
    dismiss(id).catch((e: unknown) =>
      showToast({ message: e instanceof ApiError ? e.message : "That didn't save. Please try again." }),
    );

  const rowFor = (entry: UpdateEntry): RowProps => {
    const unread = newOnOpen.has(entry.key) || isUnread(entry.key);
    if (entry.source === "server") {
      const { item } = entry;
      const name = nameOf(item.clientId);
      return {
        unread,
        title: item.type === "DAY_OFF" ? `${name}'s session falls on your day off` : `${name}'s session is outside your hours`,
        detail: sessionWhen(item.startDateTime),
        onPress: () => router.push({ pathname: "/session/[id]", params: { id: item.sessionId } }),
        actions: [
          {
            label: "Move it",
            onPress: () => router.push({ pathname: "/book", params: { moveId: item.sessionId, clientId: item.clientId } }),
          },
          { label: "Keep it", onPress: () => void keep(item.id) },
        ],
      };
    }
    if (entry.source === "phone") {
      const n = entry.notification;
      const action: RowAction =
        n.kind === "over-limit" && n.date
          ? {
              label: "See the day",
              onPress: () => {
                setViewDate(n.date!);
                router.navigate("/");
              },
            }
          : {
              label: n.kind === "payment" ? "Update payment" : "Manage subscription",
              onPress: () => void manage().catch(() => {}),
            };
      return { unread, title: n.title, detail: n.body, actions: [action] };
    }
    const { item } = entry;
    const name = nameOf(item.clientId);
    if (item.type === "BOOKED_VIA_LINK") {
      return {
        unread,
        title: `${name} booked`,
        detail: item.sessionStartDateTime ? `${sessionWhen(item.sessionStartDateTime)}, through your link` : "Through your link",
        when: happenedWhen(item.at, now),
        onPress: item.sessionId ? () => router.push({ pathname: "/session/[id]", params: { id: item.sessionId! } }) : undefined,
      };
    }
    return {
      unread,
      title: `${name}'s booking link ended`,
      detail: "Nothing was booked with it",
      when: happenedWhen(item.at, now),
      actions: [
        { label: "Send a new link", onPress: () => router.push({ pathname: "/booking-link", params: { clientId: item.clientId } }) },
      ],
    };
  };

  const sections = groupUpdates(filterUpdates(entries, filter), now);

  return (
    <ScrollView
      className="flex-1 bg-paper"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + space.xxxl }}
    >
      <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} />

      {status === "failed" && entries.length === 0 ? (
        <View className="mt-xl rounded-card border border-ink-line bg-white p-lg">
          <Text className="font-body text-body text-ink-soft">{problem}</Text>
          <View className="mt-md">
            <Button label="Try again" variant="quiet" onPress={() => void reload()} />
          </View>
        </View>
      ) : sections.length === 0 ? (
        <Text className="mt-xl font-body text-body text-ink-muted">
          {status === "loaded"
            ? filter === "all"
              ? "Nothing new. When a client books through your link, or something needs you, it shows up here."
              : "Nothing here at the moment."
            : "Loading your updates…"}
        </Text>
      ) : (
        sections.map((section) => (
          <View key={section.label} className="mt-xl">
            <Text accessibilityRole="header" className="font-body text-caption uppercase tracking-wider text-ink-faint">
              {section.label}
            </Text>
            {section.entries.map((entry) => (
              <UpdateRow key={entry.key} {...rowFor(entry)} />
            ))}
          </View>
        ))
      )}
    </ScrollView>
  );
}
