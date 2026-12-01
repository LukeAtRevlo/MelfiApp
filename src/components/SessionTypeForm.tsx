import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import { TimeWheel } from "@/components/TimeWheel";
import { formatDuration } from "@/lib/dates";
import { confirmWithWarning } from "@/lib/haptics";
import { useSchedule } from "@/state/schedule";

/** Every length the backend allows (5 minutes to 8 hours), in 5-minute steps */
const LENGTHS = Array.from({ length: 480 / 5 }, (_, i) => (i + 1) * 5);

/** The wheel's lengths, plus this type's own if it isn't on a 5-minute step (made before the wheel) */
const lengthOptions = (current: number) =>
  LENGTHS.includes(current) ? LENGTHS : [...LENGTHS, current].sort((a, b) => a - b);

/**
 * The sheet for one session type: its name and length. Used from Schedule and from the walkthrough.
 * `id` is the type to edit, or "new" to add one. Changes are kept here until saved on the server.
 * The sheet has swipe-to-dismiss off (see the layouts), so dragging the wheel can't close it.
 */
export function SessionTypeSheet({ id }: { id: string }) {
  const { schedule, addSessionType, editSessionType, removeSessionType, makeUsualSessionType } = useSchedule();

  // As it was when the sheet opened, so it doesn't turn into "A session type" while being removed
  const [existing] = useState(() => schedule.sessionTypes.find((t) => t.id === id));
  const isUsual = schedule.sessionTypes[0]?.id === existing?.id;
  const isNew = !existing;

  const [name, setName] = useState(existing?.name ?? "");
  const [minutes, setMinutes] = useState(existing?.minutes ?? 50);
  const [options] = useState(() => lengthOptions(existing?.minutes ?? 50));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const trimmed = name.trim();
  const canSave = !!trimmed && !saving;

  const run = async (action: () => Promise<void>, fallback: string) => {
    setSaving(true);
    setProblem(undefined);
    try {
      await action();
      router.back();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : fallback);
    } finally {
      setSaving(false);
    }
  };

  const save = () =>
    run(
      () =>
        existing
          ? editSessionType(existing.id, {
              ...(trimmed !== existing.name && { name: trimmed }),
              ...(minutes !== existing.minutes && { minutes }),
            })
          : addSessionType({ name: trimmed, minutes }),
      "We couldn't save this session type. Please try again.",
    );

  const confirmRemove = () =>
    confirmWithWarning(`Remove ${existing?.name}?`, "It won't be offered for new bookings. Past sessions keep it.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => run(() => removeSessionType(existing!.id), "We couldn't remove this session type. Please try again."),
      },
    ]);

  return (
    <SheetScreen
      title={isNew ? "A session type" : "Edit session type"}
      footer={
        <>
          <Button
            label={saving ? "Saving…" : isNew ? "Add session type" : "Save"}
            variant="dark"
            fullWidth
            disabled={!canSave}
            onPress={save}
          />
          {!isNew && !isUsual && (
            <Button
              label="Make this your usual session"
              variant="quiet"
              fullWidth
              disabled={saving}
              onPress={() => run(() => makeUsualSessionType(existing.id), "We couldn't change your usual session. Please try again.")}
            />
          )}
          {!isNew && schedule.sessionTypes.length > 1 && (
            <Button label="Remove this session type" variant="quiet" fullWidth disabled={saving} onPress={confirmRemove} />
          )}
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <TextField
        label="Name"
        value={name}
        onChange={setName}
        placeholder="For example, First consultation"
        hint="What you call it. Clients see this when they book."
        autoCapitalize="sentences"
        maxLength={100}
      />

      <Text className="mb-sm mt-xl font-body text-caption text-ink-faint">Length</Text>
      <TimeWheel label="Length" options={options} value={minutes} onChange={setMinutes} format={formatDuration} />
      <Text className="mt-sm text-center font-body text-caption text-ink-muted">Scroll to change, in 5-minute steps</Text>

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </SheetScreen>
  );
}
