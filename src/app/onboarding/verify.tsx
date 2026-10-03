import { useSignIn, useSignUp } from "@clerk/expo";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CodeInput } from "@/components/CodeInput";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { CODE_LENGTH, RESEND_AFTER_SECONDS, describeAuthError } from "@/lib/auth";
import { useProfile } from "@/state/profile";

/**
 * The 6-digit email code, for both sign-up (then the walkthrough) and sign-in (then the app).
 * The sign-up or sign-in started on the previous screen lives on Clerk's client, so it carries over.
 */
export default function Verify() {
  const params = useLocalSearchParams<{ email: string; mode: string }>();
  const email = params.email ?? "";
  const isSignUp = params.mode !== "sign-in";
  const { updateProfile } = useProfile();
  const { signUp, fetchStatus: signUpStatus } = useSignUp();
  const { signIn, fetchStatus: signInStatus } = useSignIn();
  const busy = signUpStatus === "fetching" || signInStatus === "fetching";

  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [secondsLeft, setSecondsLeft] = useState(RESEND_AFTER_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const resend = async () => {
    setCode("");
    setError(undefined);
    const { error: sendError } = isSignUp
      ? await signUp.verifications.sendEmailCode()
      : await signIn.emailCode.sendCode();
    if (sendError) setError(describeAuthError(sendError));
    else setSecondsLeft(RESEND_AFTER_SECONDS);
  };

  const confirm = async () => {
    setError(undefined);

    if (isSignUp) {
      const { error: verifyError } = await signUp.verifications.verifyEmailCode({ code });
      if (verifyError) return setError(describeAuthError(verifyError));
      if (signUp.status !== "complete") return setError(describeAuthError(undefined));
      await signUp.finalize();
      updateProfile({ signInMethod: "email" });
      router.push("/onboarding/name");
    } else {
      const { error: verifyError } = await signIn.emailCode.verifyCode({ code });
      if (verifyError) return setError(describeAuthError(verifyError));
      if (signIn.status !== "complete") return setError(describeAuthError(undefined));
      // Returning therapist: finishing flips the root layout's guard, which opens Today.
      // TODO: load their profile and schedule from the server once it exists
      updateProfile({ signInMethod: "email", onboarded: true });
      await signIn.finalize();
    }
  };

  return (
    <OnboardingScreen
      step={isSignUp ? 1 : undefined}
      title={
        <>
          Check your <Emphasis>email</Emphasis>.
        </>
      }
      lead={`We sent a ${CODE_LENGTH}-digit code to ${email || "your email"}. It lasts for 10 minutes.`}
      footer={<Button label="Continue" fullWidth disabled={code.length < CODE_LENGTH || busy} onPress={confirm} />}
    >
      <CodeInput
        value={code}
        onChange={(value) => {
          setCode(value);
          setError(undefined);
        }}
        length={CODE_LENGTH}
      />
      {error && (
        <Text accessibilityLiveRegion="polite" className="mt-md text-center font-body-bold text-caption text-ink">
          {error}
        </Text>
      )}

      <View className="mt-xl items-center gap-sm">
        {secondsLeft > 0 ? (
          <Text accessibilityLiveRegion="polite" className="font-body text-body text-ink-muted">
            You can ask for a new code in {secondsLeft}s
          </Text>
        ) : (
          <Button label="Send a new code" variant="quiet" onPress={resend} />
        )}
        <Button label="Use a different email" variant="quiet" onPress={() => router.back()} />
      </View>
    </OnboardingScreen>
  );
}
