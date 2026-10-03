import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { TextField } from "@/components/TextField";
import { useProfile } from "@/state/profile";
import { shadows } from "@/theme";

export default function DisplayName() {
  const { displayName, updateProfile } = useProfile();
  const [value, setValue] = useState(displayName);
  const name = value.trim();

  const next = () => {
    updateProfile({ displayName: name });
    router.push("/onboarding/hours");
  };

  return (
    <OnboardingScreen
      step={2}
      title={
        <>
          How should clients <Emphasis>see you</Emphasis>?
        </>
      }
      lead="This is the name on your booking page and in messages to clients."
      footer={
        <Button
          label="Continue"
          fullWidth
          disabled={name.length < 2}
          onPress={next}
        />
      }
    >
      <TextField
        label="Display name"
        value={value}
        onChange={setValue}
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
