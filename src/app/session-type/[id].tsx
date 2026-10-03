import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import { SESSION_LENGTH_OPTIONS, withListItem, withUsualSessionType, withoutListItem } from "@/data/schedule";
import { formatDuration } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";

const LENGTHS = SESSION_LENGTH_OPTIONS.map((minutes) => ({ value: minutes, label: formatDuration(minutes) }));

/**
 * Sheet: name and length of one session type. `id` is the type to edit, or "new" to add one.
 * Changes are kept here until Save, so Cancel leaves the type as it was.
 */
export default function SessionTypeSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { schedule, updateSchedule } = useSchedule();

  const index = schedule.sessionTypes.findIndex((t) => t.id === id);
  const existing = schedule.sessionTypes[index];
  const isNew = !existing;

  const [name, setName] = useState(existing?.name ?? "");
  const [minutes, setMinutes] = useState(existing?.minutes ?? 50);
  const trimmed = name.trim();

  const save = () => {
    const typeId = existing?.id ?? Date.now().toString(36);
    updateSchedule((current) => withListItem(current, "sessionTypes", { id: typeId, name: trimmed, minutes }));
    router.back();
  };

  const makeUsual = () => {
    updateSchedule((current) => withUsualSessionType(current, existing.id));
    router.back();
  };

  const remove = () => {
    updateSchedule((current) => withoutListItem(current, "sessionTypes", existing.id));
    router.back();
  };

  return (
    <SheetScreen
      title={isNew ? "New session type" : "Edit session type"}
      footer={
        <>
          <Button label="Save" variant="dark" fullWidth disabled={!trimmed} onPress={save} />
          {!isNew && index > 0 && <Button label="Make this your usual session" variant="quiet" fullWidth onPress={makeUsual} />}
          {!isNew && schedule.sessionTypes.length > 1 && (
            <Button label="Remove this session type" variant="quiet" fullWidth onPress={remove} />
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
        autoCapitalize="sentences"
        returnKeyType="done"
      />

      <Text className="mb-sm mt-xl font-body text-caption text-ink-faint">Length</Text>
      <ChoiceChips label="Length" options={LENGTHS} selected={[minutes]} onPress={setMinutes} />
    </SheetScreen>
  );
}
