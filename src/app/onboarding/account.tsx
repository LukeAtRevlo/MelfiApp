import { useSignIn, useSignUp } from "@clerk/expo";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { SocialSignIn } from "@/components/SocialSignIn";
import { TextField } from "@/components/TextField";
import {
  clerkErrorCode,
  describeAuthError,
  looksLikeEmail,
  useContinueAfterSignIn,
  useSocialSignIn,
  type SocialMethod,
} from "@/lib/auth";

/**
 * The one way in, for new and returning therapists alike: Google, Microsoft, or an email
 * that gets a 6-digit code. New accounts are made along the way; afterwards, anyone who hasn't
 * finished the walkthrough starts it and everyone else goes to their diary.
 */
export default function Account() {
  const { signIn, fetchStatus: signInStatus } = useSignIn();
  const { signUp, fetchStatus: signUpStatus } = useSignUp();
  const socialSignIn = useSocialSignIn();
  const continueAfterSignIn = useContinueAfterSignIn();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const withSocial = async (method: SocialMethod) => {
    setError(undefined);
    try {
      const result = await socialSignIn(method);
      if (result === "signed-in") continueAfterSignIn(method);
      if (result === "needs-name") router.push({ pathname: "/onboarding/your-name", params: { method } });
    } catch (e) {
      // Clerk already has a session: they're signed in, so carry on rather than show an error
      if (clerkErrorCode(e) === "session_exists") return continueAfterSignIn(method);
      setError(describeAuthError(e));
    }
  };

  const withEmail = async () => {
    const emailAddress = value.trim();
    setError(undefined);
    setBusy(true);
    try {
      // Returning? Send a sign-in code.
      const signInCode = await signIn.emailCode.sendCode({ emailAddress });
      if (!signInCode.error) {
        router.push({ pathname: "/onboarding/verify", params: { email: emailAddress, mode: "sign-in" } });
        return;
      }
      if (clerkErrorCode(signInCode.error) === "session_exists") return continueAfterSignIn("email");
      if (clerkErrorCode(signInCode.error) !== "form_identifier_not_found") {
        return setError(describeAuthError(signInCode.error));
      }

      // New to melfi: make the account and send a code to confirm the email
      const created = await signUp.create({ emailAddress });
      if (created.error) return setError(describeAuthError(created.error));
      const signUpCode = await signUp.verifications.sendEmailCode();
      if (signUpCode.error) return setError(describeAuthError(signUpCode.error));
      router.push({ pathname: "/onboarding/verify", params: { email: emailAddress, mode: "sign-up" } });
    } finally {
      setBusy(false);
    }
  };

  const canContinue = looksLikeEmail(value) && !busy && signInStatus !== "fetching" && signUpStatus !== "fetching";

  return (
    <OnboardingScreen
      title={
        <>
          Sign in to <Emphasis>melfi</Emphasis>.
        </>
      }
      lead="New or returning, it's the same way in. No password to remember."
      footer={<Button label="Continue with email" fullWidth disabled={!canContinue} onPress={withEmail} />}
    >
      <SocialSignIn onSelect={withSocial} />
      <TextField
        label="Email"
        value={value}
        onChange={(text) => {
          setValue(text);
          setError(undefined);
        }}
        error={error}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => canContinue && withEmail()}
      />
      {/* Where Clerk shows its bot check if a sign-up looks suspicious. Web only; empty on iOS and Android */}
      <View nativeID="clerk-captcha" className="mt-md" />
    </OnboardingScreen>
  );
}
