import { useLocalSearchParams } from "expo-router";

import { SessionTypeSheet } from "@/components/SessionTypeForm";

/** Sheet: one session type, from the walkthrough's sessions step. `id` is the type to edit, or "new". */
export default function OnboardingSessionTypeRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionTypeSheet id={id} />;
}
