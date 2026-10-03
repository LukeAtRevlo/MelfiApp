import { BrandHeart } from "@/components/BrandDot";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { useAccountOnboarded } from "@/lib/auth";
import { useProfile } from "@/state/profile";

export default function Done() {
  const { displayName, updateProfile } = useProfile();
  const { setOnboarded } = useAccountOnboarded();

  const finish = () => {
    updateProfile({ onboarded: true });
    // Remembered on the account too, so signing in on another phone skips the walkthrough
    setOnboarded(true).catch(() => {});
  };

  return (
    <OnboardingScreen
      hero={<BrandHeart size={64} />}
      title={
        <>
          You’re all <Emphasis>set</Emphasis>.
        </>
      }
      lead={`${displayName ? `Welcome, ${displayName}.` : "Welcome."} Your week is ready, and you can add your first session whenever you like.`}
      // Finishing flips the guard in the root layout, which takes the therapist to Today
      footer={<Button label="Open my diary" fullWidth onPress={finish} />}
    />
  );
}
