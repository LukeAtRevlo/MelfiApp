import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import { SESSION_LENGTH_OPTIONS } from "@/data/schedule";
import { formatDuration } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";

/** The usual lengths, plus this type's own if it's something else (the backend allows 5 to 480 minutes) */
const lengthOptions = (current: number) =>
  [...new Set([...SESSION_LENGTH_OPTIONS, current])]
    .sort((a, b) => a - b)
    .map((minutes) => ({ value: minutes, label: formatDuration(minutes) }));

/** "70" or "72.50" as typed, to whole pence; undefined if blank, NaN if it isn't a price */
function parsePrice(text: string): number | undefined {
  const cleaned = text.replace(/[£,\s]/g, "");
  if (!cleaned) return undefined;
  return /^\d{1,6}(\.\d{1,2})?$/.test(cleaned) ? Math.round(Number(cleaned) * 100) : NaN;
}

const priceText = (pence: number | undefined) =>
  pence === undefined ? "" : (pence / 100).toFixed(pence % 100 === 0 ? 0 : 2);

/**
 * Sheet: name, length and (optional) price of one session type. `id` is the type to edit, or "new" to add
 * one. Changes are kept here until Save, then saved on the server.
 */
export default function SessionTypeSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { schedule, addSessionType, editSessionType, removeSessionType, makeUsualSessionType } = useSchedule();

  // As it was when the sheet opened, so it doesn't turn into "New session type" while being removed
  const [existing] = useState(() => schedule.sessionTypes.find((t) => t.id === id));
  const isUsual = schedule.sessionTypes[0]?.id === existing?.id;
  const isNew = !existing;

  const [name, setName] = useState(existing?.name ?? "");
  const [minutes, setMinutes] = useState(existing?.minutes ?? 50);
  const [price, setPrice] = useState(priceText(existing?.pricePence));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const trimmed = name.trim();
  const pence = parsePrice(price);
  const priceError = Number.isNaN(pence) ? "Use a number, like 70 or 72.50." : undefined;
  const canSave = !!trimmed && !priceError && !saving;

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
              ...(pence !== existing.pricePence && { pricePence: pence ?? null }),
            })
          : addSessionType({ name: trimmed, minutes, ...(pence !== undefined && { pricePence: pence }) }),
      "We couldn't save this session type. Please try again.",
    );

  const confirmRemove = () =>
    Alert.alert(`Remove ${existing?.name}?`, "It won't be offered for new bookings. Past sessions keep it.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => run(() => removeSessionType(existing!.id), "We couldn't remove this session type. Please try again."),
      },
    ]);

  return (
    <SheetScreen
      title={isNew ? "New session type" : "Edit session type"}
      footer={
        <>
          <Button label={saving ? "Saving…" : "Save"} variant="dark" fullWidth disabled={!canSave} onPress={save} />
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
      <View className="gap-lg">
        <TextField
          label="Name"
          value={name}
          onChange={setName}
          placeholder="For example, First consultation"
          autoCapitalize="sentences"
          maxLength={100}
        />
        <TextField
          label="Price (optional)"
          value={price}
          onChange={setPrice}
          error={priceError}
          hint="Just for your reference. melfi doesn't take payment for sessions."
          placeholder="For example, 70"
          keyboardType="decimal-pad"
        />
      </View>

      <Text className="mb-sm mt-xl font-body text-caption text-ink-faint">Length</Text>
      <ChoiceChips label="Length" options={lengthOptions(existing?.minutes ?? 50)} selected={[minutes]} onPress={setMinutes} />

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </SheetScreen>
  );
}
