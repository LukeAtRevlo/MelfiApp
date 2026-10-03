import { useUser } from "@clerk/expo";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { useProfile } from "@/state/profile";
import { space } from "@/theme";

/** Settings → Profile: the name clients see, and the sign-in email. */
export default function ProfileScreen() {
  const { displayName, updateProfile } = useProfile();
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  const [name, setName] = useState(displayName);
  const trimmed = name.trim();
  const changed = trimmed !== displayName;

  return (
    <ScrollView
      className="flex-1 bg-paper"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.xl }}
    >
      <TextField
        label="Display name"
        value={name}
        onChange={setName}
        placeholder="e.g. Dr Luke Padula"
        autoCapitalize="words"
        hint="Shown on your booking page and in messages to clients."
      />
      <View className="mt-lg">
        <Button
          label="Save name"
          variant="dark"
          fullWidth
          disabled={!changed || trimmed.length < 2}
          onPress={() => updateProfile({ displayName: trimmed })}
        />
      </View>

      <Text className="mt-xxl font-body text-caption text-ink-faint">Email</Text>
      <Text className="mt-xs font-body text-body text-ink">{email || "Not set"}</Text>
    </ScrollView>
  );
}
