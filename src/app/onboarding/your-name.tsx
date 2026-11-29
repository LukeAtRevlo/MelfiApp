import { useSignUp } from "@clerk/expo";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { TextField } from "@/components/TextField";
import { describeAuthError, useContinueAfterSignIn } from "@/lib/auth";
import type { SignInMethod } from "@/state/profile";

const METHODS: readonly SignInMethod[] = ["apple", "google", "microsoft", "email"];

/**
 * A new account's first and last name, which melfi's Clerk settings require. Shown only when Clerk still
 * needs them: after an email code, or when Google or Microsoft didn't share a name. Finishing it creates
 * the account and signs them in.
 */
export default function YourName() {
  const params = useLocalSearchParams<{ method?: string }>();
  const method = METHODS.find((m) => m === params.method) ?? "email";
  const continueAfterSignIn = useContinueAfterSignIn();
  const { signUp, fetchStatus } = useSignUp();

  // Whatever the provider did share, to start from
  const [firstName, setFirstName] = useState(signUp.firstName ?? "");
  const [lastName, setLastName] = useState(signUp.lastName ?? "");
  const [error, setError] = useState<string>();
  const first = firstName.trim();
  const last = lastName.trim();
  const busy = fetchStatus === "fetching";

  const next = async () => {
    setError(undefined);
    const { error: updateError } = await signUp.update({ firstName: first, lastName: last });
    if (updateError) return setError(describeAuthError(updateError));
    if (signUp.status !== "complete") {
      // Clerk wants something else first (set in the Clerk dashboard); the log says what
      const { status, missingFields, unverifiedFields } = signUp;
      return setError(describeAuthError({ status, missingFields, unverifiedFields }));
    }
    await signUp.finalize();
    continueAfterSignIn(method);
  };

  return (
    <OnboardingScreen
      title={
        <>
          What&apos;s your <Emphasis>name</Emphasis>?
        </>
      }
      lead="For your melfi account. You'll choose how clients see you next."
      footer={
        <Button
          label="Continue"
          fullWidth
          disabled={first.length === 0 || last.length === 0 || busy}
          onPress={next}
        />
      }
    >
      <View className="gap-lg">
        <TextField
          label="First name"
          value={firstName}
          onChange={setFirstName}
          autoCapitalize="words"
          autoComplete="name-given"
          textContentType="givenName"
          returnKeyType="next"
        />
        <TextField
          label="Last name"
          value={lastName}
          onChange={setLastName}
          autoCapitalize="words"
          autoComplete="name-family"
          textContentType="familyName"
          returnKeyType="done"
          onSubmitEditing={() => first && last && !busy && next()}
        />
      </View>

      {error && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-body text-ink">
          {error}
        </Text>
      )}
    </OnboardingScreen>
  );
}
