import { useSignIn, useSignUp } from "@clerk/expo";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { SocialSignIn } from "@/components/SocialSignIn";
import { TextField } from "@/components/TextField";
import { clerkErrorCode, describeAuthError, looksLikeEmail, useSocialSignIn, type SocialMethod } from "@/lib/auth";
import { useProfile } from "@/state/profile";

/** Sign-up, step 1: Apple, Google, Microsoft, or an email address that gets a 6-digit code. */
export default function Account() {
  const { updateProfile } = useProfile();
  const { signUp, fetchStatus } = useSignUp();
  const { signIn } = useSignIn();
  const socialSignIn = useSocialSignIn();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const withSocial = async (method: SocialMethod) => {
    setError(undefined);
    try {
      if (!(await socialSignIn(method))) return;
      updateProfile({ signInMethod: method });
      // Someone who already had an account skips the walkthrough (the root layout sees they're onboarded)
      router.push("/onboarding/name");
    } catch (e) {
      setError(describeAuthError(e));
    }
  };

  const withEmail = async () => {
    const emailAddress = value.trim();
    setError(undefined);
    setBusy(true);
    try {
      const created = await signUp.create({ emailAddress });
      if (clerkErrorCode(created.error) === "form_identifier_exists") {
        // Already has an account: sign them in with a code instead of turning them away
        const sent = await signIn.emailCode.sendCode({ emailAddress });
        if (sent.error) return setError(describeAuthError(sent.error));
        router.push({ pathname: "/onboarding/verify", params: { email: emailAddress, mode: "sign-in" } });
        return;
      }
      if (created.error) return setError(describeAuthError(created.error));

      const sent = await signUp.verifications.sendEmailCode();
      if (sent.error) return setError(describeAuthError(sent.error));
      router.push({ pathname: "/onboarding/verify", params: { email: emailAddress, mode: "sign-up" } });
    } finally {
      setBusy(false);
    }
  };

  const canContinue = looksLikeEmail(value) && !busy && fetchStatus !== "fetching";

  return (
    <OnboardingScreen
      step={1}
      title={
        <>
          Create your <Emphasis>account</Emphasis>.
        </>
      }
      lead="Use Apple, Google, Microsoft or your email. No password to remember."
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
