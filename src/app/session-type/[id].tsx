import { useLocalSearchParams } from "expo-router";

import { SessionTypeSheet } from "@/components/SessionTypeForm";

/** Sheet: one session type, from Schedule. `id` is the type to edit, or "new" to add one. */
export default function SessionTypeRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionTypeSheet id={id} />;
}
