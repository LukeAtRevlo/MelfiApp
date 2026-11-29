import { useAuth } from "@clerk/expo";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useApi } from "@/api/client";
import { accountReady, removePhoto, updateMe, uploadPhoto, type Me, type MeUpdate, type Profession } from "@/api/me";
import { usePersistedState } from "@/lib/storage";

/** How the therapist created their account; a Google or Microsoft account can also bring its calendar */
export type SignInMethod = "apple" | "google" | "microsoft" | "email";

export type Profile = {
  /** How clients see the therapist, e.g. "Dr Luke Padula" */
  displayName: string;
  /** How they signed up, so the walkthrough can offer that account's calendar */
  signInMethod?: SignInMethod;
  /**
   * Finished the walkthrough. The account remembers it too (on the backend, and on Clerk via
   * useAccountOnboarded), which is what counts when signing in on a new phone.
   */
  onboarded: boolean;
  /** Show the weekly insight card on Today */
  showInsights: boolean;
  /** "Email me when a client books" (on by default). Copies saved before this existed don't have it */
  emailOnBooking: boolean;
  /** What best describes them (ONB-11); not chosen yet if missing */
  profession?: Profession;
  /** Their own words when profession is "OTHER" */
  professionOther?: string;
  /** Their profile photo's public address; clients see it when they book. Changed with setPhoto/removePhoto */
  photoUrl?: string;
};

const emptyProfile: Profile = { displayName: "", onboarded: false, showInsights: true, emailOnBooking: true };

/**
 * The backend's copy wins. It looks the sign-in method up from Clerk; if it hasn't one yet,
 * keep the one this phone noted at sign-up.
 */
const fromMe = (me: Me, current: Profile): Profile => ({
  displayName: me.displayName ?? "",
  signInMethod: me.signInMethod ?? current.signInMethod,
  onboarded: me.onboarded,
  showInsights: me.showInsights,
  emailOnBooking: me.emailOnBooking,
  profession: me.profession ?? undefined,
  professionOther: me.professionOther ?? undefined,
  photoUrl: me.photoUrl ?? undefined,
});

type ProfileContextValue = Profile & {
  ready: boolean;
  /** Their name on the account (first and last, from Clerk via GET /me), to suggest a display name. Not saved */
  accountName: string;
  updateProfile: (change: Partial<Profile>) => void;
  /** Saves a profession; professionOther goes only with "OTHER", as the backend requires */
  setProfession: (profession: Profession, other?: string) => void;
  /** Uploads a photo file from the phone (see lib/profilePhoto). Rejects with an ApiError if it can't */
  setPhoto: (fileUri: string) => Promise<void>;
  removePhoto: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

/**
 * The therapist's own details. Saved on the device so the app opens instantly and works offline;
 * loaded from GET /me on sign-in, and changes are sent with PATCH /me. Sign-in state and email
 * come from Clerk.
 */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile, ready] = usePersistedState("melfi:profile", emptyProfile);
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();
  // Held in memory only: it's only ever a suggestion
  const [account, setAccount] = useState<{ owner?: string; name: string }>({ name: "" });

  // Signed in (or switched account): take the backend's copy. Signed out: forget this account's details.
  useEffect(() => {
    // Wait for the saved copy too, or it could load over the reset below
    if (!isLoaded || !ready) return;
    if (!isSignedIn || !userId) {
      setProfile(emptyProfile);
      return;
    }

    let cancelled = false;
    accountReady(api, userId)
      .then((me) => {
        if (cancelled) return;
        setProfile((current) => fromMe(me, current));
        setAccount({ owner: userId ?? undefined, name: [me.firstName, me.lastName].filter(Boolean).join(" ").trim() });
      })
      .catch(() => {
        // Offline or the backend is down: carry on with the copy saved on the device
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, ready, isSignedIn, userId, api, setProfile]);

  const value = useMemo<ProfileContextValue>(
    () => ({
      ...profile,
      // A copy saved on the phone before this setting existed: it's on, like the backend's default
      emailOnBooking: profile.emailOnBooking ?? true,
      ready,
      accountName: account.owner === userId ? account.name : "",
      updateProfile: (change) => {
        // Show the change straight away, then save it
        setProfile((p) => ({ ...p, ...change }));
        if (!isSignedIn) return;
        // signInMethod stays on the phone: the backend treats it as read-only and gets it from Clerk.
        // The photo has its own upload (setPhoto), so it's never sent here.
        const { signInMethod: _local, photoUrl: _photo, ...update }: Partial<Profile> = change;
        if (Object.keys(update).length === 0) return;
        updateMe(api, update satisfies MeUpdate).catch(() => {
          // TODO: retry when back online. The device keeps the change meanwhile.
        });
      },
      setProfession: (profession, other) => {
        const professionOther = profession === "OTHER" ? other?.trim() : undefined;
        setProfile((p) => ({ ...p, profession, professionOther }));
        if (!isSignedIn) return;
        // The backend turns down professionOther with anything but "OTHER", so it's only sent then
        const update: MeUpdate = profession === "OTHER" ? { profession, professionOther } : { profession };
        updateMe(api, update).catch(() => {
          // TODO: retry when back online. The device keeps the change meanwhile.
        });
      },
      // Unlike the settings above, a photo isn't shown until it's saved: there's no file to show offline
      setPhoto: async (fileUri) => {
        const me = await uploadPhoto(api, fileUri);
        setProfile((p) => ({ ...p, photoUrl: me.photoUrl ?? undefined }));
      },
      removePhoto: async () => {
        await removePhoto(api);
        setProfile((p) => ({ ...p, photoUrl: undefined }));
      },
    }),
    [profile, ready, account, userId, setProfile, api, isSignedIn],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside ProfileProvider");
  return context;
}
