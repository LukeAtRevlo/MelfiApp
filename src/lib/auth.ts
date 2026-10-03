// Sign-up and sign-in on Clerk (@clerk/expo), using its hooks with melfi's own screens.
// Email uses a 6-digit code (no passwords). Apple, Google and Microsoft open the provider in an
// in-app browser (useSSO), which also works in Expo Go. Native Apple and Google sheets
// (@clerk/expo/apple, @clerk/expo/google) can replace this later; they need a development build.

import { isClerkAPIResponseError, useUser } from "@clerk/expo";
import { useSSO } from "@clerk/expo/experimental";
import { useCallback, useEffect } from "react";
import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";

import type { SignInMethod } from "@/state/profile";

export const CODE_LENGTH = 6;

export type SocialMethod = Exclude<SignInMethod, "email">;

/** Button labels, in the order they're offered */
export const SOCIAL_METHODS: { method: SocialMethod; label: string }[] = [
  { method: "apple", label: "Continue with Apple" },
  { method: "google", label: "Continue with Google" },
  { method: "microsoft", label: "Continue with Microsoft" },
];
export const RESEND_AFTER_SECONDS = 30;

export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const STRATEGIES = { apple: "oauth_apple", google: "oauth_google", microsoft: "oauth_microsoft" } as const;

// Lets the in-app browser hand the result back to the app once the provider is done
WebBrowser.maybeCompleteAuthSession();

/**
 * Apple, Google or Microsoft in an in-app browser. Resolves true once signed in (new accounts are
 * created on the way), false if the person closed the browser. Throws if Clerk refuses.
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
    async (method: SocialMethod) => {
      const { createdSessionId } = await startSSOFlow({ strategy: STRATEGIES[method] });
      return createdSessionId !== null;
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

/** A calm sentence for a failed step; never Clerk's raw wording. */
export function describeAuthError(error: unknown): string {
  switch (clerkErrorCode(error)) {
    case "form_identifier_not_found":
      return "There's no melfi account with that email yet. Could you create one instead?";
    case "form_identifier_exists":
      return "There's already an account with that email. Try signing in.";
    case "form_param_format_invalid":
      return "That email doesn't look quite right. Could you check it?";
    case "form_code_incorrect":
      return "That code didn't work. Could you check it and try again?";
    case "verification_expired":
      return "That code has expired. Ask for a new one below.";
    case "too_many_requests":
      return "Too many tries for now. Please wait a minute and try again.";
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
      await user.update({ unsafeMetadata: { ...user.unsafeMetadata, onboarded: value } });
    },
    [user],
  );

  return { onboarded, setOnboarded };
}
