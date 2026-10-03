import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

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
 * Sheet: one place. `id` is the place to look at, or "new" to add one.
 * Places can only be added for now; changing or removing them needs the backend to support it.
 */
export default function PlaceSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { schedule, addPlace } = useSchedule();
  const existing = schedule.places.find((p) => p.id === id);

  if (existing) return <PlaceDetails place={existing} />;
  return <NewPlace onAdd={addPlace} />;
}

function PlaceDetails({ place }: { place: Place }) {
  return (
    <SheetScreen title={place.name} footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}>
      <Text className="font-body text-caption text-ink-faint">Kind</Text>
      <Text className="mt-xs font-body text-body text-ink">{place.kind === "remote" ? "Video call" : "In person"}</Text>
      {place.address && (
        <>
          <Text className="mt-lg font-body text-caption text-ink-faint">Address</Text>
          <Text className="mt-xs font-body text-body text-ink">{place.address}</Text>
        </>
      )}
      <Text className="mt-xl font-body text-caption text-ink-muted">Changing or removing places is coming soon.</Text>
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
