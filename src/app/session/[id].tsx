import { router, useLocalSearchParams } from "expo-router";
import { MapPin, Video } from "lucide-react-native";
import { useState } from "react";
import { Text, View } from "react-native";

import { ApiError } from "@/api/client";
import type { ApiSessionStatus } from "@/api/sessions";
import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { useToast } from "@/components/Toast";
import { describeLocation, type Session } from "@/data/sessions";
import { formatTime, fromDateKey, minutesSinceMidnight, toDateKey } from "@/lib/dates";
import { confirmWithWarning } from "@/lib/haptics";
import { useSessions } from "@/state/sessions";
import { colors, shadows } from "@/theme";

/** Has it started? Only then can someone not have attended */
const hasStarted = (session: Session, now = new Date()) => {
  const today = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return session.date < today || (session.date === today && minutesSinceMidnight(session.startsAt) <= nowMinutes);
};

/** "Monday at 9:00", in the phone's time */
const dayAndTime = (iso: string) => {
  const at = new Date(iso);
  const day = at.toLocaleDateString("en-GB", { weekday: "long" });
  return `${day} at ${formatTime(at.getHours() * 60 + at.getMinutes())}`;
};

/** "Reminder goes to Alex on Monday at 9:00", "Reminder sent to Alex on Sunday at 9:00", or nothing */
const reminderLine = (session: Session) => {
  const firstName = session.clientName.split(" ")[0] || "your client";
  if (session.reminderSentAt) return `Reminder sent to ${firstName} on ${dayAndTime(session.reminderSentAt)}`;
  if (session.reminderDueAt) return `Reminder goes to ${firstName} on ${dayAndTime(session.reminderDueAt)}`;
  return undefined;
};

/**
 * Sheet: one session. Move it, cancel it, or mark that the client didn't attend, each with a way back.
 * Cancelled sessions keep their history on the server; they just leave the diary.
 */
export default function SessionSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessionById, setSessionStatus } = useSessions();
  const showToast = useToast();
  // As it was when the sheet opened, so it doesn't vanish mid-way through cancelling
  const [session] = useState(() => sessionById(id));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  if (!session) {
    return (
      <SheetScreen title="Session not found" footer={<Button label="Close" variant="dark" fullWidth onPress={() => router.back()} />}>
        <Text className="font-body text-body text-ink-soft">It may have been cancelled or moved.</Text>
      </SheetScreen>
    );
  }

  const day = fromDateKey(session.date);
  const when = `${day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${session.startsAt}–${formatTime(
    minutesSinceMidnight(session.startsAt) + session.durationMinutes,
  )}`;
  const LocationIcon = session.location.kind === "remote" ? Video : MapPin;
  const isNoShow = session.status === "no-show";
  const started = hasStarted(session);
  const reminder = reminderLine(session);

  /**
   * Change the status, close, and offer the way back. No way back once the client has been emailed:
   * undoing then would leave them thinking it's cancelled
   */
  const change = async (
    status: ApiSessionStatus,
    message: string,
    undoTo: ApiSessionStatus,
    options?: { notifyClient?: boolean },
  ) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await setSessionStatus(session.id, status, options);
      router.back();
      showToast({
        message,
        ...(!options?.notifyClient && {
          action: {
            label: "Undo",
            onPress: () =>
              setSessionStatus(session.id, undoTo).catch((e: unknown) =>
                showToast({ message: e instanceof ApiError ? e.message : "That couldn't be undone. Please try again." }),
              ),
          },
        }),
      });
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  // Ask whether to tell the client: melfi emails them (EM-06) with a calendar file that removes it
  const firstName = session.clientName.split(" ")[0] || "your client";
  const confirmCancel = () =>
    confirmWithWarning(
      `Cancel ${session.clientName}'s session?`,
      `${when}. It'll leave your diary. Shall we email ${firstName} to let them know?`,
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Cancel without emailing",
          onPress: () => change("CANCELLED", "Session cancelled", "BOOKED"),
        },
        {
          text: `Cancel and email ${firstName}`,
          style: "destructive",
          onPress: () =>
            change("CANCELLED", `Session cancelled. ${firstName} has been emailed.`, "BOOKED", { notifyClient: true }),
        },
      ],
    );

  const move = () =>
    router.push({ pathname: "/book", params: { moveId: session.id, clientId: session.clientId } });

  return (
    <SheetScreen
      title={session.clientName}
      footer={
        <>
          <Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />
          {!started && <Button label="Move" variant="quiet" fullWidth disabled={busy} onPress={move} />}
          {started && !isNoShow && (
            <Button
              label="Did not attend"
              variant="quiet"
              fullWidth
              disabled={busy}
              onPress={() => change("NO_SHOW", "Marked as did not attend", "BOOKED")}
            />
          )}
          {isNoShow && (
            <Button
              label="Mark as attended"
              variant="quiet"
              fullWidth
              disabled={busy}
              onPress={() => change("BOOKED", "Marked as attended", "NO_SHOW")}
            />
          )}
          {!started && <Button label="Cancel session" variant="quiet" fullWidth disabled={busy} onPress={confirmCancel} />}
        </>
      }
    >
      <View className="rounded-card bg-white p-lg" style={shadows.card}>
        <Text className="font-display text-lead text-ink">{when}</Text>
        <View className="mt-sm flex-row items-center gap-xs">
          <LocationIcon color={colors.inkMuted} size={16} strokeWidth={2} />
          <Text className="font-body text-body text-ink-muted">{describeLocation(session.location)}</Text>
        </View>
        {isNoShow && <Text className="mt-sm font-body-bold text-caption text-ink-soft">Did not attend</Text>}
      </View>
      {reminder && <Text className="mt-sm font-body text-caption text-ink-muted">{reminder}.</Text>}

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </SheetScreen>
  );
}
