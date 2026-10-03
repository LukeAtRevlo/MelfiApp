import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import { withListItem, withoutListItem, type Place } from "@/data/schedule";
import { useSchedule } from "@/state/schedule";

const KINDS = [
  { value: "in-person", label: "In person" },
  { value: "remote", label: "Video call" },
] as const;

/**
 * Sheet: name and kind of one place. `id` is the place to edit, or "new" to add one.
 * Changes are kept here until Save, so Cancel leaves the place as it was.
 */
export default function PlaceSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { schedule, updateSchedule } = useSchedule();

  const existing = schedule.places.find((p) => p.id === id);
  const isNew = !existing;

  const [name, setName] = useState(existing?.name ?? "");
  const [kind, setKind] = useState<Place["kind"]>(existing?.kind ?? "in-person");
  const trimmed = name.trim();

  const save = () => {
    const placeId = existing?.id ?? Date.now().toString(36);
    updateSchedule((current) => withListItem(current, "places", { id: placeId, name: trimmed, kind }));
    router.back();
  };

  const remove = () => {
    updateSchedule((current) => withoutListItem(current, "places", existing!.id));
    router.back();
  };

  return (
    <SheetScreen
      title={isNew ? "New place" : "Edit place"}
      footer={
        <>
          <Button label="Save" variant="dark" fullWidth disabled={!trimmed} onPress={save} />
          {!isNew && schedule.places.length > 1 && (
            <Button label="Remove this place" variant="quiet" fullWidth onPress={remove} />
          )}
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <TextField
        label="Name"
        value={name}
        onChange={setName}
        placeholder="For example, Harley Street, Room 2"
        autoCapitalize="words"
        returnKeyType="done"
      />

      <Text className="mb-sm mt-xl font-body text-caption text-ink-faint">Kind</Text>
      <ChoiceChips label="Kind" options={KINDS} selected={[kind]} onPress={setKind} />
    </SheetScreen>
  );
}
