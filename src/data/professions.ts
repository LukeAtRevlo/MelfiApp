// What best describes the therapist (ONB-11). The backend stores the code; the app shows its own words.
// The list and codes come from docs/API.md (Professions).

import type { Profession } from "@/api/me";

/** In the order shown */
export const PROFESSIONS: readonly Profession[] = [
  "COUNSELLOR",
  "PSYCHOTHERAPIST",
  "PSYCHOTHERAPEUTIC_COUNSELLOR",
  "CBT_THERAPIST",
  "CLINICAL_PSYCHOLOGIST",
  "COUNSELLING_PSYCHOLOGIST",
  "COUPLES_THERAPIST",
  "CHILD_ADOLESCENT_THERAPIST",
  "HYPNOTHERAPIST",
  "OTHER",
];

export const professionLabel: Record<Profession, string> = {
  COUNSELLOR: "Counsellor",
  PSYCHOTHERAPIST: "Psychotherapist",
  PSYCHOTHERAPEUTIC_COUNSELLOR: "Psychotherapeutic counsellor",
  CBT_THERAPIST: "CBT therapist",
  CLINICAL_PSYCHOLOGIST: "Clinical psychologist",
  COUNSELLING_PSYCHOLOGIST: "Counselling psychologist",
  COUPLES_THERAPIST: "Couples or relationship therapist",
  CHILD_ADOLESCENT_THERAPIST: "Child and adolescent therapist",
  HYPNOTHERAPIST: "Hypnotherapist",
  OTHER: "Something else",
};

/** The backend's limit for "Something else" in their own words */
export const PROFESSION_OTHER_MAX = 100;
