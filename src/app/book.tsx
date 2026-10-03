import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { ClientPicker } from "@/components/ClientPicker";
import { FormSection } from "@/components/FormSection";
import { WeekStrip } from "@/components/WeekStrip";
import { clients, type Client } from "@/data/clients";
import { hoursForDate } from "@/data/schedule";
import { countByDate } from "@/data/sessions";
import { formatDuration, formatTime, fromDateKey, toDateKey } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { useViewDate } from "@/state/viewDate";
import { space } from "@/theme";

/**
 * Screen: book a session yourself. Pick a day and a free time first, then the client, kind of session and place.
 * A day at or over the daily limit is pointed out gently but never blocked.
 * `clientId` picks the client in advance, e.g. from their sheet.
 */
export default function BookScreen() {
  const params = useLocalSearchParams<{ clientId?: string }>();
  const insets = useSafeAreaInsets();
  const { schedule } = useSchedule();
  const { sessionsForWeek, freeTimesOn, book } = useSessions();
  const { viewDate, setViewDate } = useViewDate();
  const today = toDateKey(new Date());

  const [client, setClient] = useState<Client | undefined>(() => clients.find((c) => c.id === params.clientId));
  const [typeId, setTypeId] = useState(schedule.sessionTypes[0].id);
  const [placeId, setPlaceId] = useState(schedule.places[0].id);
  const [date, setDate] = useState(viewDate >= today ? viewDate : today);
  const [time, setTime] = useState<number>();

  const type = schedule.sessionTypes.find((t) => t.id === typeId) ?? schedule.sessionTypes[0];
  const place = schedule.places.find((p) => p.id === placeId) ?? schedule.places[0];
  const times = freeTimesOn(date, type.minutes);
  // A time picked earlier may no longer fit after changing the day or the kind of session
  const chosenTime = time !== undefined && times.includes(time) ? time : undefined;

  const day = fromDateKey(date);
  const weekday = day.toLocaleDateString("en-GB", { weekday: "long" });
  const booked = sessionsForWeek(day).filter((s) => s.date === date).length;
  const countsForWeek = useCallback((monday: Date) => countByDate(sessionsForWeek(monday)), [sessionsForWeek]);

  const dateLabel = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const emptyMessage =
    hoursForDate(schedule, date).length === 0
        ? `${weekday} is a day off. Swipe the week or choose another day.`
        : `No free time left on ${weekday} for a ${formatDuration(type.minutes)} session. Could another day work?`;

  const confirm = () => {
    if (!client || chosenTime === undefined) return;
    book({
      id: `${date}-${formatTime(chosenTime)}-${Date.now().toString(36)}`,
      clientId: client.id,
      clientName: client.name,
      date,
      startsAt: formatTime(chosenTime),
      durationMinutes: type.minutes,
      location: place.kind === "remote" ? { kind: "remote" } : { kind: "in-person", place: place.name },
      sessionTypeId: type.id,
    });
    // Open Today on the day just booked
    setViewDate(date);
    router.back();
  };

  const confirmLabel = !client
    ? "Choose a client"
    : chosenTime === undefined
      ? "Choose a time"
      : `Book ${day.toLocaleDateString("en-GB", { weekday: "short" })} ${formatTime(chosenTime)}`;

  return (
    <View className="flex-1 bg-paper">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: space.xxl }}>
        <FormSection title="Day">
          <WeekStrip
            selectedDate={date}
            today={today}
            countsForWeek={countsForWeek}
            capacity={schedule.dailyCapacity}
            onSelect={setDate}
            futureOnly
          />
        </FormSection>

        <FormSection title={`Free times on ${dateLabel}`}>
          <View className="px-xl">
            {times.length > 0 ? (
              <ChoiceChips
                label={`Free times on ${dateLabel}`}
                options={times.map((t) => ({ value: t, label: formatTime(t) }))}
                selected={chosenTime === undefined ? [] : [chosenTime]}
                onPress={setTime}
              />
            ) : (
              <Text className="font-body text-body text-ink-muted">{emptyMessage}</Text>
            )}

            {booked >= schedule.dailyCapacity && times.length > 0 && (
              <Text className="mt-lg font-body text-caption text-ink-muted">
                {weekday} already has {booked} {booked === 1 ? "session" : "sessions"}, your daily limit is{" "}
                {schedule.dailyCapacity}. You can still book; it would be a fuller day.
              </Text>
            )}
          </View>
        </FormSection>

        <FormSection title="Client">
          <View className="px-xl">
            <ClientPicker value={client} onChange={setClient} />
          </View>
        </FormSection>

        {schedule.sessionTypes.length > 1 && (
          <FormSection title="Session">
            <View className="px-xl">
              <ChoiceChips
                label="Session"
                options={schedule.sessionTypes.map((t) => ({
                  value: t.id,
                  label: `${t.name}, ${formatDuration(t.minutes)}`,
                }))}
                selected={[type.id]}
                onPress={setTypeId}
              />
            </View>
          </FormSection>
        )}

        <FormSection title="Place">
          <View className="px-xl">
            <ChoiceChips
              label="Place"
              options={schedule.places.map((p) => ({ value: p.id, label: p.name }))}
              selected={[place.id]}
              onPress={setPlaceId}
            />
          </View>
        </FormSection>

      </ScrollView>

      <View className="border-t border-ink-line bg-paper px-xl pt-lg" style={{ paddingBottom: insets.bottom + space.lg }}>
        <Button
          label={confirmLabel}
          variant="dark"
          fullWidth
          disabled={!client || chosenTime === undefined}
          onPress={confirm}
        />
      </View>
    </View>
  );
}
