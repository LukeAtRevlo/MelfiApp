import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { describeDay, formatTime, toDateKey } from "@/lib/dates";
import { groupUpdates, type UpdateEntry } from "@/lib/updatesView";
import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";
import { useSubscription } from "@/state/subscription";
import { useUpdates } from "@/state/updates";
import { colors, maxTextScale, shadows, space } from "@/theme";

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** "Today at 10:00", "Thursday 3 December at 10:00" */
const sessionWhen = (iso: string) => {
  const d = new Date(iso);
  return `${describeDay(toDateKey(d))} at ${formatTime(minutesOf(d))}`;
};

/** When it happened, beside the row: "9:12" today, "Yesterday", "Fri" this week, otherwise "26 Nov" */
const happenedWhen = (iso: string, now: Date) => {
  const d = new Date(iso);
  const daysAgo = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
      86_400_000,
  );
  if (daysAgo <= 0) return formatTime(minutesOf(d));
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) return d.toLocaleDateString("en-GB", { weekday: "short" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

type Action = { label: string; onPress: () => void };

/** A small button for a decision card: the first is ink, the rest quiet */
function SmallButton({ label, onPress, primary }: Action & { primary: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`min-h-10 justify-center rounded-pill px-lg ${primary ? "bg-ink active:bg-ink-soft" : "bg-ink-wash active:bg-ink-line"}`}
    >
      <Text maxFontSizeMultiplier={maxTextScale} className={`font-body-bold text-caption ${primary ? "text-paper" : "text-ink"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

type DecisionProps = { kind: string; title: string; detail?: string; onPress?: () => void; actions: Action[] };

/** "Needs you": one card per decision, with small buttons, so it stands out from the news */
function DecisionCard({ kind, title, detail, onPress, actions }: DecisionProps) {
  return (
    <View className="mt-md rounded-card bg-white p-lg" style={shadows.card}>
      <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} className="active:opacity-60">
        <Text className="font-body text-caption uppercase tracking-wider text-ink-muted">{kind}</Text>
        <Text className="mt-xs font-body-bold text-body text-ink">{title}</Text>
        {detail ? <Text className="mt-xs font-body text-caption text-ink-soft">{detail}</Text> : null}
      </Pressable>
      <View className="mt-md flex-row flex-wrap gap-sm">
        {actions.map((action, i) => (
          <SmallButton key={action.label} {...action} primary={i === 0} />
        ))}
      </View>
    </View>
  );
}

type NewsProps = { title: string; detail: string; when?: string; unread: boolean; onPress?: () => void };

/** "Recently": a dot and a bold title while it's new, the detail below, when it happened on the right */
function NewsRow({ title, detail, when, unread, onPress }: NewsProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${unread ? "New: " : ""}${title}. ${detail}${when ? `. ${when}` : ""}`}
      className="flex-row gap-md border-b border-ink-line py-md active:opacity-60"
    >
      <View className={`mt-sm h-2 w-2 rounded-pill ${unread ? "bg-ink" : "bg-transparent"}`} />
      <View className="flex-1">
        <Text className={`text-body text-ink ${unread ? "font-body-bold" : "font-body"}`}>{title}</Text>
        <Text className="font-body text-caption text-ink-muted">{detail}</Text>
      </View>
      {when ? <Text className="font-body text-caption text-ink-muted">{when}</Text> : null}
    </Pressable>
  );
}

/**
 * Screen: Updates (APP-27). "Needs you" holds only decisions about a session (or the subscription);
 * "Recently" is news, newest first. Busy days live in Insights; a day going over the limit is mentioned
 * here once, as news. Opened from the bell or the card on Today.
 */
export default function UpdatesScreen() {
  const insets = useSafeAreaInsets();
  const showToast = useToast();
  const { clientById } = useClients();
  const { schedule } = useSchedule();
  const { manage } = useSubscription();
  const { status, problem, entries, isUnread, markAllSeen, dismiss, reload } = useUpdates();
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

  const decision = (entry: UpdateEntry): DecisionProps | null => {
    if (entry.source === "server") {
      const { item } = entry;
      return {
        kind: item.type === "DAY_OFF" ? "On your day off" : "Outside your hours",
        title: `${nameOf(item.clientId)}, ${sessionWhen(item.startDateTime)}`,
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
      return {
        kind: n.kind === "payment" ? "Payment" : "Subscription",
        title: n.title,
        detail: n.body,
        actions: [
          {
            label: n.kind === "payment" ? "Update payment" : "Manage subscription",
            onPress: () => void manage().catch(() => {}),
          },
        ],
      };
    }
    return null;
  };

  const news = (entry: UpdateEntry): NewsProps | null => {
    const unread = newOnOpen.has(entry.key) || isUnread(entry.key);
    if (entry.source === "busy") {
      const n = entry.notification;
      const count = n.id.split(":")[2];
      return {
        unread,
        title: `${n.date ? describeDay(n.date) : "A day"} is now over your limit`,
        detail: `${count} sessions${schedule.dailyCapacity !== null ? `, your limit is ${schedule.dailyCapacity}` : ""}. See your busy days in Insights`,
        onPress: () => router.navigate("/insights"),
      };
    }
    if (entry.source !== "recent") return null;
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
      title: `${name}'s link ended unused`,
      detail: "Tap to send another",
      when: happenedWhen(item.at, now),
      onPress: () => router.push({ pathname: "/booking-link", params: { clientId: item.clientId } }),
    };
  };

  const sections = groupUpdates(entries);

  return (
    <ScrollView
      className="flex-1 bg-paper"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + space.xxxl }}
    >
      {status === "failed" && entries.length === 0 ? (
        <View className="rounded-card border border-ink-line bg-white p-lg">
          <Text className="font-body text-body text-ink-soft">{problem}</Text>
          <View className="mt-md">
            <Button label="Try again" variant="quiet" onPress={() => void reload()} />
          </View>
        </View>
      ) : sections.length === 0 ? (
        <Text className="font-body text-body text-ink-muted">
          {status === "loaded"
            ? "Nothing new. When a client books through your link, or something needs you, it shows up here."
            : "Loading your updates…"}
        </Text>
      ) : (
        sections.map((section, i) => (
          <View key={section.label} className={i > 0 ? "mt-xxxl" : ""}>
            <View className="flex-row items-center gap-sm">
              <Text accessibilityRole="header" className="font-body-bold text-body text-ink">
                {section.label}
              </Text>
              {section.label === "Needs you" && (
                <View className="rounded-pill bg-yellow px-sm">
                  <Text className="font-body-bold text-caption text-ink">{section.entries.length}</Text>
                </View>
              )}
            </View>
            {section.label === "Needs you"
              ? section.entries.map((entry) => {
                  const card = decision(entry);
                  return card ? <DecisionCard key={entry.key} {...card} /> : null;
                })
              : section.entries.map((entry) => {
                  const row = news(entry);
                  return row ? <NewsRow key={entry.key} {...row} /> : null;
                })}
          </View>
        ))
      )}
    </ScrollView>
  );
}
