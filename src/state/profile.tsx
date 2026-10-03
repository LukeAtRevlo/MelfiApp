import { createContext, useContext, useMemo, type ReactNode } from "react";

import { usePersistedState } from "@/lib/storage";

/** How the therapist created their account; a Google or Microsoft account can also bring its calendar */
export type SignInMethod = "apple" | "google" | "microsoft" | "email";

export type Profile = {
  /** How clients see the therapist, e.g. "Dr Luke Padula" */
  displayName: string;
  /** How they last signed in, so the walkthrough can offer that account's calendar */
  signInMethod?: SignInMethod;
  /**
   * Finished the walkthrough on this phone. The account remembers it too (useAccountOnboarded),
   * which is what counts when signing in somewhere new. Sign-in state and email come from Clerk.
   */
  onboarded: boolean;
  /** Show the weekly insight card on Today */
  showInsights: boolean;
};

const emptyProfile: Profile = { displayName: "", onboarded: false, showInsights: true };

type ProfileContextValue = Profile & {
  ready: boolean;
  updateProfile: (change: Partial<Profile>) => void;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

/** The therapist's own details, saved on the device. */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile, ready] = usePersistedState("melfi:profile", emptyProfile);

  const value = useMemo<ProfileContextValue>(
    () => ({ ...profile, ready, updateProfile: (change) => setProfile((p) => ({ ...p, ...change })) }),
    [profile, ready, setProfile],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside ProfileProvider");
  return context;
}
