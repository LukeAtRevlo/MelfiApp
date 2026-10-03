import { useSignIn } from "@clerk/expo";
import { router } from "expo-router";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { SocialSignIn } from "@/components/SocialSignIn";
import { TextField } from "@/components/TextField";
import { describeAuthError, looksLikeEmail, useSocialSignIn, type SocialMethod } from "@/lib/auth";
import { useProfile } from "@/state/profile";

/** Sign-in for returning therapists: Apple, Google, Microsoft, or an email code. Skips the walkthrough. */
export default function SignIn() {
  const { updateProfile } = useProfile();
  const { signIn, fetchStatus } = useSignIn();
  const socialSignIn = useSocialSignIn();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  const withSocial = async (method: SocialMethod) => {
    setError(undefined);
    try {
      // TODO: load their profile and schedule from the server once it exists
      if (await socialSignIn(method)) updateProfile({ signInMethod: method, onboarded: true });
    } catch (e) {
      setError(describeAuthError(e));
    }
  };

  const withEmail = async () => {
    const emailAddress = value.trim();
    setError(undefined);
    const { error: sendError } = await signIn.emailCode.sendCode({ emailAddress });
    if (sendError) return setError(describeAuthError(sendError));
    router.push({ pathname: "/onboarding/verify", params: { email: emailAddress, mode: "sign-in" } });
  };

  const canContinue = looksLikeEmail(value) && fetchStatus !== "fetching";

  return (
    <OnboardingScreen
      title={
        <>
          Welcome <Emphasis>back</Emphasis>.
        </>
      }
      lead="Sign in to your melfi diary."
      footer={
        <>
          <Button label="Continue with email" fullWidth disabled={!canContinue} onPress={withEmail} />
          <Button label="New to melfi? Create an account" variant="quiet" fullWidth onPress={() => router.replace("/onboarding/account")} />
        </>
      }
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
    </OnboardingScreen>
  );
}
