import { useState } from "react";
import { View } from "react-native";

import { BrandHeart } from "@/components/BrandDot";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { ToggleRow } from "@/components/ToggleRow";
import { useAccountOnboarded } from "@/lib/auth";
import { useProfile } from "@/state/profile";

export default function Done() {
  const { displayName, updateProfile } = useProfile();
  const { setOnboarded } = useAccountOnboarded();
  // Asked here so everyone makes the choice; on to start, as insights are a big part of melfi
  const [insights, setInsights] = useState(true);

  const finish = () => {
    updateProfile({ onboarded: true, showInsights: insights });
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
    >
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        <ToggleRow
          title="Show weekly insights"
          caption="Gentle look-aheads on Today, written from your schedule totals only. Client details are never used."
          value={insights}
          onChange={setInsights}
          last
        />
      </View>
    </OnboardingScreen>
  );
}
