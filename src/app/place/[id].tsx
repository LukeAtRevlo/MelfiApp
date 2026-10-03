import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import type { Place } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

const KINDS = [
  { value: "in-person", label: "In person" },
  { value: "remote", label: "Video call" },
] as const;

/**
 * Sheet: one place. `id` is the place to edit, or "new" to add one.
 */
export default function PlaceSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { schedule, addPlace } = useSchedule();
  // The place as it was when the sheet opened: removing it takes it out of the list before the sheet
  // closes, and the sheet shouldn't turn into "New place" meanwhile
  const [existing] = useState(() => schedule.places.find((p) => p.id === id));

  if (existing) return <EditPlace place={existing} />;
  return <NewPlace onAdd={addPlace} />;
}

/** Rename it or change its address (its kind can't change), or remove it after asking. */
function EditPlace({ place }: { place: Place }) {
  const { editPlace, removePlace, canRemovePlace } = useSchedule();
  const [name, setName] = useState(place.name);
  const [address, setAddress] = useState(place.address ?? "");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const isInPerson = place.kind === "in-person";
  const change = {
    ...(name.trim() !== place.name && { name: name.trim() }),
    ...(isInPerson && address.trim() !== (place.address ?? "") && { address: address.trim() }),
  };
  const changed = Object.keys(change).length > 0;
  const canSave = changed && !!name.trim() && (!isInPerson || !!address.trim()) && !saving;
  const removable = canRemovePlace(place.id);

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

  const save = () => run(() => editPlace(place.id, change), "We couldn't save this place. Please try again.");

  // Past sessions keep showing where they were; it just can't be used for new ones
  const confirmRemove = () =>
    Alert.alert(`Remove ${place.name}?`, "It won't be offered for new sessions. Past sessions still show it.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => run(() => removePlace(place.id), "We couldn't remove this place. Please try again."),
      },
    ]);

  return (
    <SheetScreen
      title={isInPerson ? "In person" : "Video call"}
      footer={
        <>
          <Button label={saving ? "Saving…" : "Save"} variant="dark" fullWidth disabled={!canSave} onPress={save} />
          {removable && <Button label="Remove this place" variant="quiet" fullWidth disabled={saving} onPress={confirmRemove} />}
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <View className="gap-lg">
        <TextField label="Name" value={name} onChange={setName} autoCapitalize="words" />
        {isInPerson && (
          <TextField
            label="Address"
            value={address}
            onChange={setAddress}
            hint="Shown to clients once they've booked."
            autoCapitalize="words"
            textContentType="fullStreetAddress"
          />
        )}
      </View>

      {!removable && (
        <Text className="mt-lg font-body text-caption text-ink-muted">
          Your working hours need at least one place, so add another before removing this one.
        </Text>
      )}
      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </SheetScreen>
  );
}

function NewPlace({ onAdd }: { onAdd: (place: Omit<Place, "id">) => Promise<Place> }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Place["kind"]>("in-person");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const isInPerson = kind === "in-person";
  const canSave = !!name.trim() && (!isInPerson || !!address.trim()) && !saving;

  const save = async () => {
    setSaving(true);
    setProblem(undefined);
    try {
      await onAdd({ name: name.trim(), kind, ...(isInPerson && { address: address.trim() }) });
      router.back();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "We couldn't add this place. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetScreen
      title="New place"
      footer={
        <>
          <Button label={saving ? "Adding…" : "Add place"} variant="dark" fullWidth disabled={!canSave} onPress={save} />
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <Text className="mb-sm font-body text-caption text-ink-faint">Kind</Text>
      <ChoiceChips label="Kind" options={KINDS} selected={[kind]} onPress={setKind} />

      <View className="mt-xl gap-lg">
        <TextField
          label="Name"
          value={name}
          onChange={setName}
          placeholder={isInPerson ? "For example, Harley Street, Room 2" : "For example, Zoom"}
          autoCapitalize="words"
        />
        {isInPerson && (
          <TextField
            label="Address"
            value={address}
            onChange={setAddress}
            placeholder="For example, 1 Harley Street, London"
            hint="Shown to clients once they've booked."
            autoCapitalize="words"
            textContentType="fullStreetAddress"
          />
        )}
      </View>

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </SheetScreen>
  );
}
