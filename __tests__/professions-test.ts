import { PROFESSIONS, professionLabel } from "@/data/professions";

// The backend's codes (docs/API.md, Professions). If it adds one, add it here and to the list.
const BACKEND_CODES = [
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

describe("professions", () => {
  it("offers every backend code exactly once, with 'Something else' last", () => {
    expect([...PROFESSIONS].sort()).toEqual([...BACKEND_CODES].sort());
    expect(new Set(PROFESSIONS).size).toBe(PROFESSIONS.length);
    expect(PROFESSIONS[PROFESSIONS.length - 1]).toBe("OTHER");
  });

  it("has words for each, in sentence case", () => {
    for (const code of PROFESSIONS) {
      const label = professionLabel[code];
      expect(label.length).toBeGreaterThan(0);
      // Only the first letter is a capital, apart from the abbreviation CBT
      const rest = label.replace("CBT", "cbt").slice(1);
      expect(rest).toBe(rest.toLowerCase());
    }
  });
});
