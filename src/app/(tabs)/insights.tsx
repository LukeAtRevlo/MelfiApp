import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import {
  BellRing,
  CalendarDays,
  Check,
  ChevronRight,
  CreditCard,
  Link2,
  Mail,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  type LucideIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import type { ApiInsights, ApiNeedsYouItem, ApiRecentItem, RatingReason, SummaryRating } from "@/api/insights";
import { BreathingDot } from "@/components/BreathingDot";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { FadeIn, staggeredEntering } from "@/components/FadeIn";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { InsightsIcon } from "@/components/InsightsIcon";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useToast } from "@/components/Toast";
import { describeDay, formatTime, toDateKey } from "@/lib/dates";
import { tick } from "@/lib/haptics";
import { busyDaysAhead, hoursNumber, type BusyDay, type InsightPeriod, type NeedsYouEntry } from "@/lib/insightsView";
import { usePersistedState } from "@/lib/storage";
import { useCalmLoading } from "@/lib/useCalmLoading";
import { useClients } from "@/state/clients";
import { useInsights } from "@/state/insights";
import type { AppNotification, NotificationKind } from "@/state/notifications";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { useSubscription } from "@/state/subscription";
import { useViewDate } from "@/state/viewDate";
import { colors, fonts, gradients, maxTextScale, radii, shadows, space } from "@/theme";

const PERIODS: { value: InsightPeriod; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

/** How many recent things to show; older ones aren't news any more */
const RECENT_LIMIT = 8;

/** "Today at 9:12", "Yesterday at 18:00", "Mon 17 Nov at 9:00" */
const whenWords = (iso: string) => {
  const at = new Date(iso);
  return `${describeDay(toDateKey(at))} at ${formatTime(at.getHours() * 60 + at.getMinutes())}`;
};


const PHONE_ICONS: Record<NotificationKind, LucideIcon> = {
  payment: CreditCard,
  trial: Sparkles,
  ending: CreditCard,
  "over-limit": CalendarDays,
};

const RECENT_ICONS: Record<ApiRecentItem["type"], LucideIcon> = {
  BOOKED_VIA_LINK: Link2,
  REMINDER_SENT: Mail,
  LINK_ENDED_UNUSED: BellRing,
};

/** "Summary" with the Insights lightbulb, at the top of either card */
function SummaryLabel({ color, className }: { color: string; className: string }) {
  return (
    <View className="flex-row items-center gap-xs">
      <InsightsIcon color={color} size={14} />
      <Text className={`font-body text-caption ${className}`}>Summary</Text>
    </View>
  );
}

const REASONS: { value: RatingReason; label: string }[] = [
  { value: "NOT_ACCURATE", label: "Not accurate" },
  { value: "NOT_USEFUL", label: "Not useful" },
  { value: "DIDNT_SOUND_RIGHT", label: "Didn't sound right" },
];

/** One thumb: an outline, or yellow when chosen. Tapping the chosen one takes it back */
function Thumb({ kind, chosen, onPress }: { kind: SummaryRating; chosen: boolean; onPress: () => void }) {
  const Icon = kind === "UP" ? ThumbsUp : ThumbsDown;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={kind === "UP" ? "Helpful" : "Not helpful"}
      accessibilityState={{ selected: chosen }}
      hitSlop={4}
      className={`h-10 w-10 items-center justify-center rounded-pill ${chosen ? "bg-yellow" : "border border-paper-line"}`}
    >
      <Icon color={chosen ? colors.ink : colors.paper} fill={chosen ? colors.ink : "none"} size={18} strokeWidth={2} />
    </Pressable>
  );
}

/**
 * APP-33: "Was this helpful?" with thumbs up and down, under an AI-written summary. A thumbs down
 * offers set reasons (optional, never free text, so nothing personal can be typed in).
 */
function RateSummary({ summary, onRate }: { summary: ApiInsights["summary"]; onRate: (r: SummaryRating | null, why?: RatingReason | null) => void }) {
  const rating = summary.rating ?? null;
  const choose = (kind: SummaryRating) => {
    tick();
    onRate(rating === kind ? null : kind);
  };
  return (
    <View className="mt-lg border-t border-paper-line pt-md">
      <View className="flex-row items-center gap-sm">
        <Text accessibilityLiveRegion="polite" className="flex-1 font-body text-caption text-paper-soft">
          {rating === "UP" ? "Thanks, glad it helped." : rating === "DOWN" ? "Thanks for telling us." : "Was this helpful?"}
        </Text>
        <Thumb kind="UP" chosen={rating === "UP"} onPress={() => choose("UP")} />
        <Thumb kind="DOWN" chosen={rating === "DOWN"} onPress={() => choose("DOWN")} />
      </View>
      {rating === "DOWN" && (
        <View className="mt-md">
          <Text className="font-body text-caption text-paper">
            What was off? <Text className="text-paper-soft">(optional)</Text>
          </Text>
          <View accessibilityLabel="What was off" className="mt-sm flex-row flex-wrap gap-sm">
            {REASONS.map((reason) => {
              const chosen = summary.ratingReason === reason.value;
              return (
                <Pressable
                  key={reason.value}
                  onPress={() => {
                    tick();
                    onRate("DOWN", chosen ? null : reason.value);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen }}
                  className={`min-h-9 justify-center rounded-pill px-md ${chosen ? "bg-paper" : "border border-paper-line"}`}
                >
                  <Text maxFontSizeMultiplier={maxTextScale} className={`font-body-bold text-caption ${chosen ? "text-ink" : "text-paper"}`}>
                    {reason.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

/** The dark summary card (APP-02), with the breathing dot while the sentence is written (APP-19) */
function SummaryCard({
  data,
  pending,
  gaveUp,
  onRate,
}: {
  data?: ApiInsights;
  pending: boolean;
  gaveUp: boolean;
  onRate: (rating: SummaryRating | null, reason?: RatingReason | null) => void;
}) {
  // The AI took too long: melfi's own sentence for the same totals, written by the backend
  // (InsightSentences), so the wording lives in one place. Never a blank card
  const sentence = data ? (data.summary.text ?? (gaveUp ? (data.summary.fallback ?? undefined) : undefined)) : undefined;
  const writing = !data || (pending && !sentence);
  // "Looking over your diary…" only when it takes a moment, and then for at least a breath (no flicker)
  const showWriting = useCalmLoading(writing);

  // A quiet week: a lighter card with melfi's own words (APP-03)
  if (data?.quiet && !writing && !showWriting) {
    return (
      <FadeIn trigger="quiet">
        <View className="rounded-card bg-ink-wash p-xl">
          <SummaryLabel color={colors.inkMuted} className="text-ink-muted" />
          <Text className="mt-sm font-body text-body text-ink-soft">{sentence}</Text>
        </View>
      </FadeIn>
    );
  }

  return (
    <LinearGradient
      colors={gradients.insight}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radii.card, padding: space.xl }, shadows.lifted]}
    >
      <SummaryLabel color={colors.paperSoft} className="text-paper-soft" />
      <View accessibilityLiveRegion="polite" accessibilityState={{ busy: writing }}>
        {showWriting ? (
          <View className="mt-sm min-h-24 gap-md">
            <View className="flex-row items-center gap-sm">
              <BreathingDot size={18} />
              <Text style={{ fontFamily: fonts.displayItalic }} className="text-lead text-paper">
                Looking over your diary…
              </Text>
            </View>
            <View className="h-3 w-full rounded-pill bg-paper-line" />
            <View className="h-3 w-3/5 rounded-pill bg-paper-line" />
          </View>
        ) : writing ? (
          // Still loading, but only just: hold the space, so the card doesn't jump when the words arrive
          <View className="mt-sm min-h-24" />
        ) : (
          <FadeIn trigger={sentence ?? ""}>
            <Text className="mt-sm font-body text-lead text-paper">{sentence}</Text>
          </FadeIn>
        )}
      </View>

      {data && (
        <FadeIn trigger="totals">
          <View className="mt-lg flex-row gap-md border-t border-paper-line pt-lg">
            <Stat value={String(data.totals.sessions)} label={data.totals.sessions === 1 ? "session" : "sessions"} />
            <Stat value={hoursNumber(data.totals.hoursWithClients)} label={`${data.totals.hoursWithClients === 1 ? "hour" : "hours"} with clients`} />
            <Stat value={String(data.totals.restDays)} label={data.totals.restDays === 1 ? "rest day" : "rest days"} />
          </View>
        </FadeIn>
      )}

      {/* Only the AI's sentences are rated; melfi's own wording doesn't ask */}
      {data && !writing && !showWriting && data.summary.source === "AI" && data.summary.status === "READY" && data.summary.fingerprint && (
        <RateSummary summary={data.summary} onRate={onRate} />
      )}
    </LinearGradient>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1" accessible accessibilityLabel={`${value} ${label}`}>
      <Text className="font-display text-title text-paper">{value}</Text>
      <Text className="font-body text-caption text-paper-soft">{label}</Text>
    </View>
  );
}

/** A session on a day off or outside hours: move it, or keep it and stop being asked */
function SessionNeedsYou({ item, clientName, onKeep }: { item: ApiNeedsYouItem; clientName: string; onKeep: () => void }) {
  const start = new Date(item.startDateTime);
  const when = `${describeDay(toDateKey(start))} at ${formatTime(start.getHours() * 60 + start.getMinutes())}`;
  return (
    <View className="rounded-card bg-white p-lg" style={shadows.card}>
      <View className="flex-row items-center gap-sm">
        <CalendarDays color={colors.ink} size={18} strokeWidth={2} />
        <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">
          {item.type === "DAY_OFF" ? "Day off" : "Outside your hours"}
        </Text>
      </View>
      <Text accessibilityRole="header" className="mt-md font-body-bold text-body text-ink">
        {item.type === "DAY_OFF"
          ? `${clientName}'s session falls on your day off`
          : `${clientName}'s session is outside your hours`}
      </Text>
      <Text className="mt-xs font-body text-body text-ink-soft">{when}.</Text>
      <View className="mt-lg flex-row flex-wrap gap-sm">
        <Button
          label="Move this session"
          variant="dark"
          onPress={() => router.push({ pathname: "/book", params: { moveId: item.sessionId, clientId: item.clientId } })}
        />
        <Button label="Keep it" variant="quiet" onPress={onKeep} />
      </View>
    </View>
  );
}

/** Something the phone noticed: payment, trial, or a day busier than the limit */
function PhoneNeedsYou({ notification, action }: { notification: AppNotification; action: { label: string; onPress: () => void } }) {
  const Icon = PHONE_ICONS[notification.kind];
  return (
    <View className="rounded-card border border-ink-line bg-white p-lg">
      <View className="flex-row items-start gap-md">
        <Icon color={colors.ink} size={20} strokeWidth={2} />
        <View className="flex-1">
          <Text accessibilityRole="header" className="font-body-bold text-body text-ink">
            {notification.title}
          </Text>
          <Text className="mt-xs font-body text-body text-ink-soft">{notification.body}</Text>
        </View>
      </View>
      <View className="ml-xxxl mt-md">
        <Button label={action.label} variant="quiet" onPress={action.onPress} />
      </View>
    </View>
  );
}

/**
 * "Busy days ahead": every day over the daily limit in the next two weeks, in one card. A pattern about
 * workload rather than a to-do, so it lives here, not in Updates. Tap a day to open it.
 */
function BusyDaysCard(props: {
  days: BusyDay[];
  limit: number;
  onOpenDay: (date: string) => void;
  onChangeLimit: () => void;
  onHide: () => void;
}) {
  const { days, limit, onOpenDay, onChangeLimit, onHide } = props;
  return (
    <View className="mt-xxxl">
      <Text accessibilityRole="header" className="font-body-bold text-body text-ink">
        Busy days ahead
      </Text>
      <View className="mt-md overflow-hidden rounded-card bg-white" style={shadows.card}>
        <View className="px-lg pb-sm pt-lg">
          <Text className="font-body text-caption uppercase tracking-wider text-ink-muted">Over your limit of {limit}</Text>
          <Text className="mt-xs font-body-bold text-body text-ink">
            {days.length === 1 ? "1 day" : `${days.length} days`} in the next two weeks
          </Text>
        </View>
        {days.map((day) => (
          <Pressable
            key={day.date}
            onPress={() => onOpenDay(day.date)}
            accessibilityRole="button"
            accessibilityLabel={`${describeDay(day.date)}, ${day.count} sessions`}
            accessibilityHint="Opens the day"
            className="min-h-12 flex-row items-center gap-md border-t border-ink-line px-lg active:bg-ink-wash"
          >
            <Text className="flex-1 font-body text-body text-ink">{describeDay(day.date)}</Text>
            <Text className="font-body text-caption text-ink-muted">{day.count} sessions</Text>
            <View className="h-1 w-11 rounded-pill bg-yellow" />
            <ChevronRight color={colors.ink} size={16} strokeWidth={2.25} />
          </Pressable>
        ))}
        <View className="flex-row flex-wrap gap-lg px-lg pb-md pt-sm">
          <Pressable onPress={onChangeLimit} accessibilityRole="button" className="min-h-9 justify-center active:opacity-60">
            <Text className="font-body-bold text-caption text-ink">Change my limit</Text>
          </Pressable>
          <Pressable onPress={onHide} accessibilityRole="button" className="min-h-9 justify-center active:opacity-60">
            <Text className="font-body text-caption text-ink-soft">{"That's fine, hide these"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** Screen: the Insights tab. Totals and a summary for this week or month, what needs you, and what's happened. */
export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const showToast = useToast();
  const { clientById } = useClients();
  const { manage } = useSubscription();
  const { setViewDate } = useViewDate();
  const {
    period,
    setPeriod,
    label,
    status,
    data,
    problem,
    summaryPending,
    summaryGaveUp,
    needsYou,
    dismiss,
    rate,
    markSeen,
    reload,
  } = useInsights();
  const [refreshing, setRefreshing] = useState(false);

  // Opening the tab: fresh numbers, and the phone's items count as seen. Through refs, so this runs on
  // opening only, not again when the period changes (the provider loads that itself)
  const onOpen = useRef({ reload, markSeen });
  useEffect(() => {
    onOpen.current = { reload, markSeen };
  });
  useFocusEffect(
    useCallback(() => {
      void onOpen.current.reload();
      onOpen.current.markSeen();
    }, []),
  );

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
  const firstNameOf = (clientId: string) => clientById(clientId)?.firstName ?? "a client";

  const keep = (id: string) =>
    dismiss(id).catch((e: unknown) =>
      showToast({ message: e instanceof ApiError ? e.message : "That didn't save. Please try again." }),
    );

  // Busy days have their own card now, so what's left here is payment and the trial
  const phoneAction = (n: AppNotification) => ({
    label: n.kind === "payment" ? "Update payment" : "Manage subscription",
    onPress: () => manage().catch(() => {}),
  });

  // "Busy days ahead": days over the limit in the next two weeks, unless hidden as they are
  const { schedule } = useSchedule();
  const { upcomingSessions } = useSessions();
  const [hiddenBusy, setHiddenBusy] = usePersistedState("melfi:busy-days-hidden", [] as string[]);
  const busyKey = (day: BusyDay) => `${day.date}:${day.count}`;
  const busyDays = busyDaysAhead(upcomingSessions, schedule.dailyCapacity, toDateKey(new Date())).filter(
    (day) => !hiddenBusy.includes(busyKey(day)),
  );

  const recentLine = (r: ApiRecentItem) =>
    r.type === "BOOKED_VIA_LINK"
      ? `${nameOf(r.clientId)} booked through a link`
      : r.type === "REMINDER_SENT"
        ? `Reminder sent to ${firstNameOf(r.clientId)}`
        : `${nameOf(r.clientId)}'s booking link ended without a booking`;

  const quiet = data?.quiet;
  const word = period === "week" ? "week" : "month";

  const renderNeedsYou = (entry: NeedsYouEntry) =>
    entry.source === "server" ? (
      <SessionNeedsYou item={entry.item} clientName={nameOf(entry.item.clientId)} onKeep={() => keep(entry.item.id)} />
    ) : (
      <PhoneNeedsYou notification={entry.notification} action={phoneAction(entry.notification)} />
    );

  return (
    <ScrollView
      className="flex-1 bg-paper"
      // Starts below the status bar, so the pull-to-refresh spinner appears there and not under the notch
      style={{ marginTop: insets.top }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      contentContainerStyle={{ paddingTop: space.lg, paddingBottom: tabBarInset, paddingHorizontal: space.xl }}
    >
      <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">{label}</Text>
      <Text accessibilityRole="header" className="mt-xs font-display text-heading text-ink">
        {quiet ? (
          <>
            A <Emphasis>quiet</Emphasis> {word}.
          </>
        ) : (
          <>
            Your <Emphasis>{word}</Emphasis>.
          </>
        )}
      </Text>

      <View className="mt-lg">
        <SegmentedControl options={PERIODS} value={period} onChange={setPeriod} />
      </View>

      <View className="mt-xl">
        {status === "failed" ? (
          <View className="rounded-card border border-ink-line bg-white p-lg">
            <Text className="font-body text-body text-ink-soft">{problem}</Text>
            <View className="mt-md">
              <Button label="Try again" variant="quiet" onPress={() => void reload()} />
            </View>
          </View>
        ) : (
          <SummaryCard
            data={data}
            pending={summaryPending}
            gaveUp={summaryGaveUp}
            onRate={(rating, reason) =>
              void rate(rating, reason).catch((e: unknown) =>
                showToast({ message: e instanceof ApiError ? e.message : "That didn't save. Please try again." }),
              )
            }
          />
        )}
      </View>

      {busyDays.length > 0 && schedule.dailyCapacity !== null && (
        <BusyDaysCard
          days={busyDays}
          limit={schedule.dailyCapacity}
          onOpenDay={(date) => {
            setViewDate(date);
            router.navigate("/");
          }}
          onChangeLimit={() => router.push("/daily-limit")}
          // Hidden as they are: if a day gets busier still, it comes back
          onHide={() => setHiddenBusy((current) => [...new Set([...current, ...busyDays.map(busyKey)])])}
        />
      )}

      <View className="mt-xxxl flex-row items-center gap-sm">
        <Text accessibilityRole="header" className="font-body-bold text-body text-ink">
          Needs you
        </Text>
        {needsYou.length > 0 && (
          <View className="rounded-pill bg-yellow px-sm">
            <Text className="font-body-bold text-caption text-ink">{needsYou.length}</Text>
          </View>
        )}
      </View>
      {needsYou.length === 0 ? (
        <View className="mt-md flex-row items-center gap-md rounded-card border border-ink-line p-lg">
          <View className="h-8 w-8 items-center justify-center rounded-pill bg-mint">
            <Check color={colors.ink} size={16} strokeWidth={2.5} />
          </View>
          <Text className="flex-1 font-body text-body text-ink">{"Nothing needs you. You're all caught up."}</Text>
        </View>
      ) : (
        <View className="mt-md gap-md">
          {needsYou.map((entry, i) => (
            <Animated.View key={entry.key} entering={staggeredEntering(i)}>
              {renderNeedsYou(entry)}
            </Animated.View>
          ))}
        </View>
      )}

      <Text accessibilityRole="header" className="mt-xxxl font-body-bold text-body text-ink">
        Recently
      </Text>
      {data && data.recent.length === 0 ? (
        <Text className="mt-md font-body text-body text-ink-muted">
          Nothing yet. Bookings through links and reminders show up here.
        </Text>
      ) : (
        <View className="mt-sm">
          {(data?.recent ?? []).slice(0, RECENT_LIMIT).map((r, i, list) => {
            const Icon = RECENT_ICONS[r.type];
            return (
              <View
                key={`${r.type}:${r.at}:${r.sessionId ?? r.bookingLinkId ?? i}`}
                className={`flex-row gap-md py-md ${i < list.length - 1 ? "border-b border-ink-line" : ""}`}
              >
                <View className="h-8 w-8 items-center justify-center rounded-pill bg-ink-wash">
                  <Icon color={colors.ink} size={16} strokeWidth={2} />
                </View>
                <View className="flex-1">
                  <Text className="font-body text-body text-ink">{recentLine(r)}</Text>
                  <Text className="font-body text-caption text-ink-muted">{whenWords(r.at)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
