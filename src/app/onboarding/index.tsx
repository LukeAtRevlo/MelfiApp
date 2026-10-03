import { useAuth } from "@clerk/expo";
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { Logo } from "@/components/Logo";
import { OnboardingScreen } from "@/components/OnboardingScreen";

export default function Welcome() {
  // Signed in but the walkthrough isn't finished (they left partway): pick up where it starts.
  // Only while this screen is showing; during sign-in it sits underneath, and the sign-in screens
  // decide where to go next.
  const { isSignedIn } = useAuth();
  useFocusEffect(
    useCallback(() => {
      if (isSignedIn) router.replace("/onboarding/name");
    }, [isSignedIn]),
  );

  return (
    <OnboardingScreen
      canGoBack={false}
      hero={<Logo size={40} />}
      title={
        <>
          Your diary, <Emphasis>your way</Emphasis>.
        </>
      }
      lead="A calm diary for therapists. Set your hours, protect your capacity, and let clients book gently."
      footer={<Button label="Continue" fullWidth onPress={() => router.push("/onboarding/account")} />}
    />
  );
}
