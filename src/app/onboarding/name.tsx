import { useClerk } from "@clerk/expo";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { ProfilePhotoPicker } from "@/components/ProfilePhotoPicker";
import { TextField } from "@/components/TextField";
import { useProfile } from "@/state/profile";
import { shadows } from "@/theme";

export default function DisplayName() {
  const { signOut } = useClerk();
  const { displayName, accountName, updateProfile } = useProfile();
  // Starts with the name they chose before, or else the name on their account, until they type
  const [typed, setTyped] = useState<string>();
  const value = typed ?? (displayName || accountName);
  const name = value.trim();

  // Signed in with the wrong account partway through: sign out and start again
  const switchAccount = async () => {
    await signOut();
    router.replace("/onboarding");
  };

  const next = () => {
    updateProfile({ displayName: name });
    router.push("/onboarding/profession");
  };

  return (
    <OnboardingScreen
      step={1}
      // Signed in by now, so there's no going back to the sign-in screen
      canGoBack={false}
      title={
        <>
          How should clients <Emphasis>see you</Emphasis>?
        </>
      }
      lead="This is the name on your booking page and in messages to clients."
      footer={
        <>
          <Button label="Continue" fullWidth disabled={name.length < 2} onPress={next} />
          <Button label="Use a different account" variant="quiet" fullWidth onPress={switchAccount} />
        </>
      }
    >
      <View className="mb-xl">
        <ProfilePhotoPicker />
      </View>
      <TextField
        label="Display name"
        value={value}
        onChange={setTyped}
        placeholder="e.g. Dr Jennifer Melfi"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => name.length >= 2 && next()}
      />

      {/* A live preview of the client-facing booking page */}
      <View className="mt-xl rounded-card bg-white p-xl" style={shadows.card}>
        <Text className="font-body text-caption text-ink-faint">
          Your booking page
        </Text>
        <Text className="mt-sm font-body text-body text-ink-muted">
          Book a session with
        </Text>
        <Text
          className={`font-display text-title ${name ? "text-ink" : "text-ink-disabled"}`}
        >
          {name || "Your name"}
        </Text>
      </View>
    </OnboardingScreen>
  );
}
