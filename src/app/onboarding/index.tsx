import { router } from "expo-router";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { Logo } from "@/components/Logo";
import { OnboardingScreen } from "@/components/OnboardingScreen";

export default function Welcome() {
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
      footer={
        <>
          <Button label="Get started" fullWidth onPress={() => router.push("/onboarding/account")} />
          <Button
            label="I already have an account"
            variant="quiet"
            fullWidth
            onPress={() => router.push("/onboarding/sign-in")}
          />
        </>
      }
    />
  );
}
