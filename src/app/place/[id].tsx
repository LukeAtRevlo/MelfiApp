import { useLocalSearchParams } from "expo-router";

import { PlaceSheet, type PlaceKind } from "@/components/PlaceForm";

/**
 * Sheet: one place, from Schedule. `id` is the place to edit, or "new" to add one; `kind` (optional)
 * picks in person or online up front.
 */
export default function PlaceRoute() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: PlaceKind }>();
  return <PlaceSheet id={id} kind={kind} />;
}
