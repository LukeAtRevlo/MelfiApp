import { router, useLocalSearchParams } from "expo-router";
import { Send } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError, useApi } from "@/api/client";
import { createBookingLink } from "@/api/bookingLinks";
import { AddPlaceNotice } from "@/components/AddPlaceNotice";
import { Button } from "@/components/Button";
import { ChoiceChips, toggleChoice } from "@/components/ChoiceChips";
import { ClientPicker } from "@/components/ClientPicker";
import { FormSection } from "@/components/FormSection";
import { ScheduleGate } from "@/components/ScheduleGate";
import { hoursForDate } from "@/data/schedule";
import { addDays, formatDuration, fromDateKey, toDateKey } from "@/lib/dates";
import { bookingPageUrl } from "@/lib/links";
import { useProfile } from "@/state/profile";
import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { space } from "@/theme";

type DaysChoice = 7 | 14 | 28;

const DAYS_OPTIONS: { value: DaysChoice; label: string }[] = [
  { value: 7, label: "Next 7 days" },
  { value: 14, label: "Next 2 weeks" },
  { value: 28, label: "Next 4 weeks" },
];

// Placeholder until the backend has /booking-links: a link made on the phone, which the website can't open
const placeholderLinkId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * Screen: send a client a magic link to book one of the times on offer.
 * Narrow what's offered by kind of session, place (e.g. only in person) and how far ahead.
 * Privacy: the link carries only an id, and the booking page shows nothing personal until the
 * client has entered a one-time code. The share message never includes client details.
 */
export default function BookingLinkScreen() {
  const params = useLocalSearchParams<{ clientId?: string }>();
  const insets = useSafeAreaInsets();
  const { schedule, loaded } = useSchedule();
  const { displayName } = useProfile();
  const { freeTimesOn, addLink, weekStatus } = useSessions();
  const now = new Date();

  const { clientById } = useClients();
  const [clientId, setClientId] = useState(params.clientId);
  const [shareProblem, setShareProblem] = useState<string>();
  const api = useApi();
  const client = clientById(clientId);
  // The usual session type until others are picked
  const [pickedTypeIds, setPickedTypeIds] = useState<string[]>();
  const typeIds = pickedTypeIds ?? (schedule.sessionTypes[0] ? [schedule.sessionTypes[0].id] : []);
  // Every place until some are picked, so places added meanwhile are offered too
  const [pickedPlaceIds, setPickedPlaceIds] = useState<string[]>();
  const placeIds = pickedPlaceIds ?? schedule.places.map((p) => p.id);
  const [daysChoice, setDaysChoice] = useState<DaysChoice>(14);

  const offeredTypes = schedule.sessionTypes.filter((t) => typeIds.includes(t.id));
  const shortest = Math.min(...offeredTypes.map((t) => t.minutes));

  // Days on offer: the working days in the range
  const dates = Array.from({ length: daysChoice }, (_, i) => toDateKey(addDays(now, i))).filter(
    (d) => hoursForDate(schedule, d).length > 0,
  );
  const freeByDate = dates.map((d) => freeTimesOn(d, shortest).length);
  // Free times count booked sessions, so they're only right once those weeks have arrived
  const sessionsReady = dates.every((d) => weekStatus(fromDateKey(d)) === "loaded");
  const freeTimes = freeByDate.reduce((sum, n) => sum + n, 0);
  const freeDays = freeByDate.filter((n) => n > 0).length;

  const firstName = client?.name.split(" ")[0];
  // Free times come from the real hours, so nothing is offered until they've loaded
  const canShare = loaded && sessionsReady && !!client && placeIds.length > 0 && freeTimes > 0;

  const share = async () => {
    if (!client) return;
    setShareProblem(undefined);
    const offeredDates = dates.filter((_, i) => freeByDate[i] > 0);

    // The backend issues the link (an unguessable token on melfi.care). Until it can, fall back to a
    // placeholder so the rest of the flow can still be tried
    let id: string;
    let url: string;
    try {
      const created = await createBookingLink(api, {
        clientId: client.id,
        sessionTypeIds: typeIds,
        placeIds,
        dates: offeredDates,
      });
      id = created.id;
      url = created.url;
    } catch (e) {
      if (!(e instanceof ApiError && (e.status === 404 || e.status === 405))) {
        setShareProblem(e instanceof ApiError ? e.message : "We couldn't create the link. Please try again.");
        return;
      }
      if (__DEV__) console.warn("[booking-links] Not on the backend yet: sharing a placeholder link that won't open");
      id = placeholderLinkId();
      url = bookingPageUrl(id);
    }

    const from = displayName.trim() || "Your therapist";
    const result = await Share.share({ message: `${from} has shared some times for you to book a session: ${url}` });
    if (result.action !== Share.sharedAction) return;

    addLink({
      id,
      clientId: client.id,
      sessionTypeIds: typeIds,
      placeIds,
      dates: offeredDates,
      createdAt: new Date().toISOString(),
    });
    router.back();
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
          <FormSection title="Sessions to offer">
            <View className="px-xl">
              <ChoiceChips
                label="Sessions to offer"
                multiple
                options={schedule.sessionTypes.map((t) => ({ value: t.id, label: `${t.name}, ${formatDuration(t.minutes)}` }))}
                selected={typeIds}
                onPress={(id) => setPickedTypeIds(toggleChoice(typeIds, id))}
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
              {!sessionsReady
                ? "Checking your free times…"
                : freeTimes > 0
                ? `${firstName ?? "Your client"} will see ${plural(freeTimes, "free time")} across ${plural(freeDays, "day")}, and can pick one.`
                : "There's no free time on those days yet. Could you offer more days, or open more hours in Schedule?"}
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
