import { useLocalSearchParams } from "expo-router";

import { PlaceSheet, type PlaceKind } from "@/components/PlaceForm";

/**
 * Sheet: one place, during the walkthrough. The same sheet as Schedule's; it lives here too because
 * the app's own screens aren't open until the walkthrough is done.
 */
export default function OnboardingPlaceRoute() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: PlaceKind }>();
  return <PlaceSheet id={id} kind={kind} />;
}
