// GET /me and PATCH /me: the signed-in therapist's own profile.
// The backend takes `id` and `email` from the Clerk token, and `signInMethod` from Clerk itself,
// so the app never sends them.
// The first GET /me creates the account's row on the backend.

import type { ApiClient } from "@/api/client";
import type { SignInMethod } from "@/state/profile";

/** Paid access: a trial or subscription. Without it, the server answers 402 to anything that creates or changes */
export type MeAccess = {
  /** false: show the paywall */
  hasAccess: boolean;
  isTrial: boolean;
  /** When the trial or paid period ends (UTC); null if none */
  expiresAt: string | null;
};

/** The backend's profession codes (ONB-11). The app shows its own label for each */
export type Profession =
  | "COUNSELLOR"
  | "PSYCHOTHERAPIST"
  | "PSYCHOTHERAPEUTIC_COUNSELLOR"
  | "CBT_THERAPIST"
  | "CLINICAL_PSYCHOLOGIST"
  | "COUNSELLING_PSYCHOLOGIST"
  | "COUPLES_THERAPIST"
  | "CHILD_ADOLESCENT_THERAPIST"
  | "HYPNOTHERAPIST"
  | "OTHER";

export type Me = {
  /** melfi's own id for this account (a UUID, not Clerk's id) */
  id: string;
  /** Copied from Clerk; null unless added to Clerk's session token. Read-only */
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  /** null until they've chosen one */
  displayName: string | null;
  onboarded: boolean;
  showInsights: boolean;
  /** "Email me when a client books". On by default */
  emailOnBooking: boolean;
  /** null until chosen in onboarding */
  profession: Profession | null;
  /** Their own words when profession is "OTHER"; null otherwise */
  professionOther: string | null;
  signInMethod: SignInMethod | null;
  /** Their profile photo's public address, or null for none. Clients see it when they book. Read-only here */
  photoUrl: string | null;
  access: MeAccess;
};

/**
 * The fields the app can change; send only the ones that changed. signInMethod is read-only.
 * professionOther is required with "OTHER" and not allowed with anything else.
 */
export type MeUpdate = Partial<
  Pick<
    Me,
    | "displayName"
    | "onboarded"
    | "showInsights"
    | "emailOnBooking"
    | "profession"
    | "professionOther"
  >
>;

export const getMe = (api: ApiClient) => api.get<Me>("/me");

/** How long one GET /me is shared: long enough to cover everything loading at sign-in */
const SHARE_FOR_MS = 30_000;
let shared: { owner: string; at: number; me: Promise<Me> } | undefined;

/**
 * GET /me, shared by everything that loads at sign-in. The backend creates a new account on its first
 * request, so the rest (schedule, clients, sessions…) wait for this one rather than all racing to create
 * it at once. `owner` is the signed-in Clerk user. A failure isn't kept, so trying again asks again.
 */
export function accountReady(api: ApiClient, owner: string): Promise<Me> {
  if (shared && shared.owner === owner && Date.now() - shared.at < SHARE_FOR_MS)
    return shared.me;
  const entry = { owner, at: Date.now(), me: getMe(api) };
  shared = entry;
  entry.me.catch(() => {
    if (shared === entry) shared = undefined;
  });
  return entry.me;
}

export const updateMe = (api: ApiClient, change: MeUpdate) =>
  api.patch<Me>("/me", change);

export const deleteMe = (api: ApiClient) => api.delete("/me");

/**
 * Sets the profile photo from an image file on the phone (already shrunk to a small JPEG; see
 * lib/profilePhoto). Returns the account with its new photoUrl.
 */
export const uploadPhoto = (api: ApiClient, fileUri: string) => {
  const form = new FormData();
  // React Native's FormData takes a file as { uri, name, type }; api.upload sends it
  form.append("photo", { uri: fileUri, name: "photo.jpg", type: "image/jpeg" } as unknown as Blob);
  return api.upload<Me>("/me/photo", form);
};

/** Removes the profile photo. Returns the account with photoUrl null */
export const removePhoto = (api: ApiClient) => api.delete<Me>("/me/photo");
