// GET /me and PATCH /me: the signed-in therapist's own profile.
// The backend takes `id` and `email` from the Clerk token, and `signInMethod` from Clerk itself,
// so the app never sends them.
// The first GET /me creates the account's row on the backend.

import type { ApiClient } from "@/api/client";
import type { SignInMethod } from "@/state/profile";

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
  signInMethod: SignInMethod | null;
};

/** The fields the app can change; send only the ones that changed. signInMethod is read-only. */
export type MeUpdate = Partial<Pick<Me, "displayName" | "onboarded" | "showInsights">>;

export const getMe = (api: ApiClient) => api.get<Me>("/me");

export const updateMe = (api: ApiClient, change: MeUpdate) => api.patch<Me>("/me", change);

export const deleteMe = (api: ApiClient) => api.delete("/me");
