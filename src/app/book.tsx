import { Stack, router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { AddPlaceNotice } from "@/components/AddPlaceNotice";
import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { ClientPicker } from "@/components/ClientPicker";
import { FormSection } from "@/components/FormSection";
import { ScheduleGate } from "@/components/ScheduleGate";
import { useToast } from "@/components/Toast";
import { SessionsGate } from "@/components/SessionsGate";
import { WeekStrip } from "@/components/WeekStrip";
import { hoursForDate } from "@/data/schedule";
import { countByDate } from "@/data/sessions";
import {
  formatDuration,
  formatTime,
  fromDateKey,
  toDateKey,
} from "@/lib/dates";
import { success } from "@/lib/haptics";
import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { useViewDate } from "@/state/viewDate";
import { space } from "@/theme";

/**
 * Screen: book a session yourself. Pick a day and a free time first, then the client, kind of session and place.
 * A day at or over the daily limit is pointed out gently but never blocked.
 * `clientId` picks the client in advance, e.g. from their sheet. With `moveId`, it moves that session
 * instead: same client and length, a new day, time or place.
 */
export default function BookScreen() {
  const params = useLocalSearchParams<{ clientId?: string; moveId?: string }>();
  const insets = useSafeAreaInsets();
  const { schedule, loaded } = useSchedule();
  const {
    sessionsForWeek,
    weekStatus,
    freeTimesOn,
    book,
    sessionById,
    moveSession,
    setSessionStatus,
  } = useSessions();
  const showToast = useToast();
  // Moving an existing session: it keeps its client and length
  const [moving] = useState(() =>
    params.moveId ? sessionById(params.moveId) : undefined,
  );
  const { viewDate, setViewDate } = useViewDate();
  const today = toDateKey(new Date());

  const { clientById } = useClients();
  const [clientId, setClientId] = useState(params.clientId);
  const client = clientById(clientId);
  // The usual session type until another is picked
  const [typeId, setTypeId] = useState<string>();
  const [placeId, setPlaceId] = useState<string | undefined>(moving?.placeId);
  const [date, setDate] = useState(() => {
    const start = moving?.date ?? viewDate;
    return start >= today ? start : today;
  });
  const [time, setTime] = useState<number>();
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const type =
    schedule.sessionTypes.find((t) => t.id === typeId) ??
    schedule.sessionTypes[0];
  // The first place until one is picked; none until a place has been added
  const place =
    schedule.places.find((p) => p.id === placeId) ?? schedule.places[0];
  const length = moving?.durationMinutes ?? type?.minutes ?? 50;
  // The session being moved doesn't block its own time
  const times = freeTimesOn(date, length, moving?.id);
  // A time picked earlier may no longer fit after changing the day or the kind of session
  const chosenTime =
    time !== undefined && times.includes(time) ? time : undefined;

  const day = fromDateKey(date);
  const weekday = day.toLocaleDateString("en-GB", { weekday: "long" });
  const booked = sessionsForWeek(day).filter((s) => s.date === date).length;
  const countsForWeek = useCallback(
    (monday: Date) => countByDate(sessionsForWeek(monday)),
    [sessionsForWeek],
  );

  const dateLabel = day.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const emptyMessage =
    hoursForDate(schedule, date).length === 0
      ? `${weekday} is a day off. Swipe the week or choose another day.`
      : `No free time left on ${weekday} for a ${formatDuration(length)} session. Could another day work?`;

  const confirm = async () => {
    if (!client || !place || chosenTime === undefined) return;
    setSaving(true);
    setProblem(undefined);
    const shortWhen = `${day.toLocaleDateString("en-GB", { weekday: "short" })} ${formatTime(chosenTime)}`;
    try {
      if (moving) {
        await moveSession(moving.id, {
          placeId: place.id,
          date,
          startMinutes: chosenTime,
          durationMinutes: length,
        });
        success();
        setViewDate(date);
        // Close this and the session's sheet underneath
        router.dismiss(2);
        showToast({ message: `Moved to ${shortWhen}` });
        return;
      }

      const created = await book({
        clientId: client.id,
        placeId: place.id,
        sessionTypeId: type?.id,
        date,
        startMinutes: chosenTime,
        durationMinutes: length,
      });
      success();
      // Open Today on the day just booked
      setViewDate(date);
      router.back();
      showToast({
        message: `Booked ${shortWhen} with ${client.firstName}`,
        action: {
          label: "Undo",
          onPress: () =>
            setSessionStatus(created.id, "CANCELLED").catch(() =>
              showToast({
                message:
                  "That couldn't be undone. You can cancel it from Today.",
              }),
            ),
        },
      });
    } catch (e) {
      setProblem(
        e instanceof ApiError
          ? e.message
          : "We couldn't book this session. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmLabel = saving
    ? moving
      ? "Moving…"
      : "Booking…"
    : !client
      ? "Choose a client"
      : !place
        ? "Add a place first"
        : chosenTime === undefined
          ? "Choose a time"
          : `${moving ? "Move to" : "Book"} ${day.toLocaleDateString("en-GB", { weekday: "short" })} ${formatTime(chosenTime)}`;

  return (
    <View className="flex-1 bg-paper">
      {moving && <Stack.Screen options={{ title: "Move session" }} />}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: space.xxl }}
      >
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
            <ScheduleGate>
              <SessionsGate date={date}>
                {times.length > 0 ? (
                  <ChoiceChips
                    label={`Free times on ${dateLabel}`}
                    options={times.map((t) => ({
                      value: t,
                      label: formatTime(t),
                    }))}
                    selected={chosenTime === undefined ? [] : [chosenTime]}
                    onPress={setTime}
                  />
                ) : (
                  <Text className="font-body text-body text-ink-muted">
                    {emptyMessage}
                  </Text>
                )}

                {booked >= schedule.dailyCapacity && times.length > 0 && (
                  <Text className="mt-lg font-body text-caption text-ink-muted">
                    {weekday} already has {booked}{" "}
                    {booked === 1 ? "session" : "sessions"}, your daily limit is{" "}
                    {schedule.dailyCapacity}. You can still book; it would be a
                    fuller day.
                  </Text>
                )}
              </SessionsGate>
            </ScheduleGate>
          </View>
        </FormSection>

        <FormSection title="Client">
          <View className="px-xl">
            {moving ? (
              <Text className="font-body-bold text-body text-ink">
                {moving.clientName}
              </Text>
            ) : (
              <ClientPicker
                value={client}
                onChange={(c) => setClientId(c?.id)}
              />
            )}
          </View>
        </FormSection>

        {!moving && schedule.sessionTypes.length > 1 && (
          <FormSection title="Session">
            <View className="px-xl">
              <ChoiceChips
                label="Session"
                options={schedule.sessionTypes.map((t) => ({
                  value: t.id,
                  label: `${t.name}, ${formatDuration(t.minutes)}`,
                }))}
                selected={type ? [type.id] : []}
                onPress={setTypeId}
              />
            </View>
          </FormSection>
        )}

        <FormSection title="Place">
          <View className="px-xl">
            {place ? (
              <ChoiceChips
                label="Place"
                options={schedule.places.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
                selected={[place.id]}
                onPress={setPlaceId}
              />
            ) : (
              <AddPlaceNotice />
            )}
          </View>
        </FormSection>
      </ScrollView>

      <View
        className="border-t border-ink-line bg-paper px-xl pt-lg"
        style={{ paddingBottom: insets.bottom + space.lg }}
      >
        {problem && (
          <Text
            accessibilityLiveRegion="polite"
            className="mb-md text-center font-body-bold text-caption text-ink"
          >
            {problem}
          </Text>
        )}
        <Button
          label={confirmLabel}
          variant="dark"
          fullWidth
          disabled={
            saving ||
            !loaded ||
            weekStatus(day) !== "loaded" ||
            !client ||
            !place ||
            chosenTime === undefined
          }
          onPress={confirm}
        />
      </View>
    </View>
  );
}
