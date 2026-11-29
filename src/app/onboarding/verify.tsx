import { useSignIn, useSignUp } from "@clerk/expo";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CodeInput } from "@/components/CodeInput";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { CODE_LENGTH, RESEND_AFTER_SECONDS, describeAuthError, needsName, useContinueAfterSignIn } from "@/lib/auth";

/**
 * The 6-digit email code. `mode` says whether the previous screen started a sign-in (known email)
 * or a sign-up (new email); that lives on Clerk's client, so it carries over. Either way, the
 * same rule then decides between the walkthrough and the diary.
 */
export default function Verify() {
  const params = useLocalSearchParams<{ email: string; mode: string }>();
  const email = params.email ?? "";
  const isSignUp = params.mode !== "sign-in";
  const continueAfterSignIn = useContinueAfterSignIn();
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
      // New accounts need a first and last name before Clerk will create them
      if (signUp.status === "missing_requirements" && needsName(signUp.missingFields)) {
        router.push({ pathname: "/onboarding/your-name", params: { method: "email" } });
        return;
      }
      if (signUp.status !== "complete") {
        // Clerk wants something else first (set in the Clerk dashboard); the log says what
        const { status, missingFields, unverifiedFields } = signUp;
        return setError(describeAuthError({ status, missingFields, unverifiedFields }));
      }
      await signUp.finalize();
    } else {
      const { error: verifyError } = await signIn.emailCode.verifyCode({ code });
      if (verifyError) return setError(describeAuthError(verifyError));
      if (signIn.status !== "complete") return setError(describeAuthError(undefined));
      await signIn.finalize();
    }
    continueAfterSignIn("email");
  };

  return (
    <OnboardingScreen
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
