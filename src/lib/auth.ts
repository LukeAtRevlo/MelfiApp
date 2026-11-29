// Sign-up and sign-in on Clerk (@clerk/expo), using its hooks with melfi's own screens.
// Email uses a 6-digit code (no passwords). Apple, Google and Microsoft open the provider in an
// in-app browser (useSSO), which also works in Expo Go. Native Apple and Google sheets
// (@clerk/expo/apple, @clerk/expo/google) can replace this later; they need a development build.

import { getClerkInstance, isClerkAPIResponseError, useAuth, useUser } from "@clerk/expo";
import { useSSO } from "@clerk/expo/experimental";
import { router } from "expo-router";
import { useCallback, useEffect } from "react";
import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";

import { useProfile, type SignInMethod } from "@/state/profile";

export const CODE_LENGTH = 6;

export type SocialMethod = Exclude<SignInMethod, "email">;

/** Button labels, in the order they're offered. Apple is left out for now (the type keeps it for older accounts) */
export const SOCIAL_METHODS: { method: SocialMethod; label: string }[] = [
  { method: "google", label: "Continue with Google" },
  { method: "microsoft", label: "Continue with Microsoft" },
];
export const RESEND_AFTER_SECONDS = 30;

export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const STRATEGIES = { apple: "oauth_apple", google: "oauth_google", microsoft: "oauth_microsoft" } as const;

// Lets the in-app browser hand the result back to the app once the provider is done
WebBrowser.maybeCompleteAuthSession();

/** Clerk still needs a first or last name before it will create the account */
export const needsName = (missingFields: readonly string[] | undefined) =>
  !!missingFields?.some((field) => field === "first_name" || field === "last_name");

export type SocialSignInResult = "signed-in" | "needs-name" | "cancelled";

/**
 * Apple, Google or Microsoft in an in-app browser. Resolves "signed-in" once signed in (new accounts are
 * created on the way), "needs-name" when a new account's provider didn't share a first and last name
 * (ask on /onboarding/your-name), or "cancelled" if the person closed the browser. Throws if Clerk refuses.
 */
export function useSocialSignIn() {
  const { startSSOFlow } = useSSO();

  // Android opens the browser faster when it's warmed up first
  useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  return useCallback(
    async (method: SocialMethod): Promise<SocialSignInResult> => {
      const { createdSessionId, signUp } = await startSSOFlow({ strategy: STRATEGIES[method] });
      if (createdSessionId) return "signed-in";
      if (signUp?.status === "missing_requirements" && needsName(signUp.missingFields)) return "needs-name";
      return "cancelled";
    },
    [startSSOFlow],
  );
}

/** Clerk's error code, e.g. "form_identifier_exists", from either kind of Clerk error. */
export function clerkErrorCode(error: unknown): string | undefined {
  if (isClerkAPIResponseError(error)) return error.errors[0]?.code;
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") return error.code;
  return undefined;
}

/** A calm sentence for a failed step; never Clerk's raw wording. Development builds log the real error. */
export function describeAuthError(error: unknown): string {
  if (__DEV__) {
    const detail = isClerkAPIResponseError(error) ? error.errors[0] : error;
    console.warn("[auth]", clerkErrorCode(error) ?? "no code", detail);
  }
  switch (clerkErrorCode(error)) {
    case "form_param_format_invalid":
      return "That email doesn't look quite right. Could you check it?";
    case "form_code_incorrect":
      return "That code didn't work. Could you check it and try again?";
    case "verification_expired":
      return "That code has expired. Ask for a new one below.";
    case "too_many_requests":
    case "rate_limit_exceeded":
      return "Too many tries for now. Please wait a few minutes and try again.";
    default:
      return "Something went wrong there. Please try again.";
  }
}

/**
 * Whether this account has finished the walkthrough. Kept on the Clerk user so it follows the
 * therapist to a new phone; returning users who sign in with Apple, Google or Microsoft skip it.
 */
export function useAccountOnboarded() {
  const { user } = useUser();
  const onboarded = user?.unsafeMetadata.onboarded === true;

  const setOnboarded = useCallback(
    async (value: boolean) => {
      if (!user) return;
      // Merges into what's there, so anything else kept on the account stays as it is
      await user.updateMetadata({ unsafeMetadata: { onboarded: value } });
    },
    [user],
  );

  return { onboarded, setOnboarded };
}

/** Signed in and through the walkthrough (on this phone or on the account), so the diary can open. */
export function useInApp() {
  const { isSignedIn } = useAuth();
  const { onboarded: accountOnboarded } = useAccountOnboarded();
  const { onboarded } = useProfile();
  return !!isSignedIn && (accountOnboarded || onboarded);
}

/**
 * Whether the account that just signed in has finished the walkthrough before. Read straight from
 * Clerk because hooks only catch up on the next render, too late to decide where to go next.
 */
const justSignedInAccountIsOnboarded = () => getClerkInstance().user?.unsafeMetadata.onboarded === true;

/**
 * Where to go once signed in, the same for every way in: someone who has finished the walkthrough
 * goes to their diary (the root layout opens it); anyone new, or who stopped partway, starts it.
 */
export function useContinueAfterSignIn() {
  const { updateProfile } = useProfile();

  return useCallback(
    (method: SignInMethod) => {
      if (justSignedInAccountIsOnboarded()) {
        // TODO: load their schedule and sessions from the server once those endpoints exist
        updateProfile({ signInMethod: method, onboarded: true });
        return;
      }
      updateProfile({ signInMethod: method, onboarded: false });
      router.push("/onboarding/name");
    },
    [updateProfile],
  );
}
