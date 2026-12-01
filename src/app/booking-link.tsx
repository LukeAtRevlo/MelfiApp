import { router, useLocalSearchParams } from "expo-router";
import { Send } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ScrollView, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError, useApi } from "@/api/client";
import {
  createBookingLink,
  previewBookingLink,
  type ApiBookingLinkPreview,
  type NewBookingLink,
} from "@/api/bookingLinks";
import { AddPlaceNotice } from "@/components/AddPlaceNotice";
import { Button } from "@/components/Button";
import { ChoiceChips, toggleChoice } from "@/components/ChoiceChips";
import { ClientPicker } from "@/components/ClientPicker";
import { FormSection } from "@/components/FormSection";
import { ScheduleGate } from "@/components/ScheduleGate";
import { hoursForDate } from "@/data/schedule";
import { addDays, formatDuration, fromDateKey, toDateKey } from "@/lib/dates";
import { success } from "@/lib/haptics";
import { useProfile } from "@/state/profile";
import { useAvailability, type FreeTime } from "@/state/availability";
import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";
import { space } from "@/theme";

// The backend offers at most 62 days, so 6 weeks fits
type DaysChoice = 7 | 14 | 28 | 42;

const DAYS_OPTIONS: { value: DaysChoice; label: string }[] = [
  { value: 7, label: "Next 7 days" },
  { value: 14, label: "Next 2 weeks" },
  { value: 28, label: "Next 4 weeks" },
  { value: 42, label: "Next 6 weeks" },
];

/** A free time's start, as a timestamp */
const startsAt = (time: FreeTime) => fromDateKey(time.date).getTime() + time.minutes * 60_000;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** "17 November", from a date key */
const dayMonth = (key: string) => fromDateKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** "17 to 30 November" (or "28 November to 11 December") */
const dateRange = (from: string, to: string) =>
  from === to
    ? dayMonth(from)
    : fromDateKey(from).getMonth() === fromDateKey(to).getMonth()
      ? `${fromDateKey(from).getDate()} to ${dayMonth(to)}`
      : `${dayMonth(from)} to ${dayMonth(to)}`;

/** "Monday 1 December", for when the link stops working */
const longDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** How long to wait after the last change before asking the server, so tapping through chips stays calm */
const PREVIEW_DELAY_MS = 300;

/**
 * Screen: send a client a single-use link to book one of the times on offer.
 * Narrow what's offered by kind of session, place (e.g. only in person) and how far ahead.
 * Privacy: the link carries only an unguessable token, and the booking page never shows who the client
 * is. The share message never includes client details.
 */
export default function BookingLinkScreen() {
  const params = useLocalSearchParams<{ clientId?: string }>();
  const insets = useSafeAreaInsets();
  const { schedule, loaded } = useSchedule();
  const { displayName } = useProfile();
  const now = new Date();

  const { clientById } = useClients();
  const [clientId, setClientId] = useState(params.clientId);
  const [shareProblem, setShareProblem] = useState<string>();
  const api = useApi();
  const client = clientById(clientId);
  // A link offers one kind of session: the usual one until another is picked
  const [pickedTypeId, setPickedTypeId] = useState<string>();
  const type = schedule.sessionTypes.find((t) => t.id === pickedTypeId) ?? schedule.sessionTypes[0];
  // Every place until some are picked, so places added meanwhile are offered too
  const [pickedPlaceIds, setPickedPlaceIds] = useState<string[]>();
  const placeIds = pickedPlaceIds ?? schedule.places.map((p) => p.id);
  const [daysChoice, setDaysChoice] = useState<DaysChoice>(14);

  const fromDate = toDateKey(now);
  const toDate = toDateKey(addDays(now, daysChoice - 1));

  // Days on offer: the working days in the range
  const dates = Array.from({ length: daysChoice }, (_, i) => toDateKey(addDays(now, i))).filter(
    (d) => hoursForDate(schedule, d).length > 0,
  );
  // Free times from the backend for that kind of session, at the places offered
  const free = useAvailability(
    type && placeIds.length > 0
      ? {
          from: fromDate,
          to: toDate,
          length: { sessionTypeId: type.id },
          ...(placeIds.length === 1 && { locationId: placeIds[0] }),
        }
      : undefined,
  );
  // Clients can't pick anything sooner than the minimum notice, so those times aren't counted
  const earliest = now.getTime() + schedule.minimumNoticeHours * 3_600_000;
  const freeByDate = dates.map(
    (d) =>
      (free.byDate[d] ?? []).filter(
        (t) => t.placeIds.some((id) => placeIds.includes(id)) && startsAt(t) >= earliest,
      ).length,
  );
  const sessionsReady = free.status === "loaded";
  const freeTimes = freeByDate.reduce((sum, n) => sum + n, 0);
  const freeDays = freeByDate.filter((n) => n > 0).length;

  const firstName = client?.name.split(" ")[0];

  // What the link would offer, exactly as the booking page will work it out (minimum notice included)
  const request: NewBookingLink | undefined =
    client && type && placeIds.length > 0
      ? {
          clientId: client.id,
          sessionTypeId: type.id,
          // Empty means any place, so places added later are offered too
          locationIds: placeIds.length === schedule.places.length ? [] : placeIds,
          fromDate,
          toDate,
        }
      : undefined;
  const requestKey = request ? JSON.stringify(request) : undefined;
  const [preview, setPreview] = useState<{ key: string; result?: ApiBookingLinkPreview }>();
  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      previewBookingLink(api, JSON.parse(requestKey) as NewBookingLink)
        .then((result) => !cancelled && setPreview({ key: requestKey, result }))
        // Couldn't ask: the count worked out on the phone stands in
        .catch(() => !cancelled && setPreview({ key: requestKey }));
    }, PREVIEW_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [api, requestKey]);
  // Only the answer for what's chosen now; an older one is never shown
  const previewed = preview?.key === requestKey ? preview?.result : undefined;
  const previewPending = !!requestKey && preview?.key !== requestKey;

  const offered = previewed ? previewed.freeTimeCount : freeTimes;
  // Free times come from the real hours, so nothing is offered until they've loaded
  const canShare = loaded && sessionsReady && !previewPending && !!request && offered > 0;

  const summary =
    free.status === "failed" && !previewed
      ? (free.problem ?? "We couldn't check your free times. Please try again.")
      : !sessionsReady || previewPending
        ? "Checking your free times…"
        : previewed
          ? previewed.freeTimeCount > 0
            ? `${firstName} can choose from ${plural(previewed.freeTimeCount, "free time")}, ${dateRange(previewed.fromDate, previewed.toDate)}. ` +
              `The link works once, until ${longDay(previewed.expiresAt)}.`
            : "There's no free time on those days yet. Could you offer more days, or open more hours in Schedule?"
          : freeTimes > 0
            ? `${firstName ?? "Your client"} will see ${plural(freeTimes, "free time")} across ${plural(freeDays, "day")}, and can pick one.`
            : "There's no free time on those days yet. Could you offer more days, or open more hours in Schedule?";

  const share = async () => {
    if (!request) return;
    setShareProblem(undefined);

    // The backend issues the link (an unguessable token on melfi.care) and keeps it
    let url: string;
    try {
      const created = await createBookingLink(api, request);
      url = created.url;
    } catch (e) {
      setShareProblem(e instanceof ApiError ? e.message : "We couldn't create the link. Please try again.");
      return;
    }

    const from = displayName.trim() || "Your therapist";
    const result = await Share.share({ message: `${from} has shared some times for you to book a session: ${url}` });
    if (result.action === Share.sharedAction) {
      success();
      router.back();
    }
  };

  return (
    <View className="flex-1 bg-paper">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: space.xxl }}>
        <FormSection title="Client">
          <View className="px-xl">
            <ClientPicker value={client} onChange={(c) => setClientId(c?.id)} />
          </View>
        </FormSection>

        {schedule.sessionTypes.length > 1 && (
          <FormSection title="Session to offer">
            <View className="px-xl">
              <ChoiceChips
                label="Session to offer"
                options={schedule.sessionTypes.map((t) => ({ value: t.id, label: `${t.name}, ${formatDuration(t.minutes)}` }))}
                selected={type ? [type.id] : []}
                onPress={setPickedTypeId}
              />
            </View>
          </FormSection>
        )}

        <FormSection title="Places to offer">
          <View className="px-xl">
            {schedule.places.length > 0 ? (
              <ChoiceChips
                label="Places to offer"
                multiple
                options={schedule.places.map((p) => ({ value: p.id, label: p.name }))}
                selected={placeIds}
                onPress={(id) => setPickedPlaceIds(toggleChoice(placeIds, id))}
              />
            ) : (
              <AddPlaceNotice />
            )}
          </View>
        </FormSection>

        <FormSection title="Days to offer">
          <View className="px-xl">
            <ChoiceChips label="Days to offer" options={DAYS_OPTIONS} selected={[daysChoice]} onPress={setDaysChoice} />
          </View>
        </FormSection>

        <View className="mt-xxl px-xl">
          <ScheduleGate>
            <Text accessibilityLiveRegion="polite" className="font-body text-body text-ink-soft">
              {summary}
            </Text>
          </ScheduleGate>
        </View>
      </ScrollView>

      <View className="border-t border-ink-line bg-paper px-xl pt-lg" style={{ paddingBottom: insets.bottom + space.lg }}>
        {shareProblem && (
          <Text accessibilityLiveRegion="polite" className="mb-md text-center font-body-bold text-caption text-ink">
            {shareProblem}
          </Text>
        )}
        <Button
          label={client ? `Share link with ${firstName}` : "Choose a client"}
          variant="dark"
          icon={Send}
          fullWidth
          disabled={!canShare}
          onPress={share}
        />
      </View>
    </View>
  );
}
