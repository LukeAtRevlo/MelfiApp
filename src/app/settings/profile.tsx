import { useUser } from "@clerk/expo";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import type { Profession } from "@/api/me";
import { Button } from "@/components/Button";
import { OptionList } from "@/components/OptionList";
import { ProfilePhotoPicker } from "@/components/ProfilePhotoPicker";
import { TextField } from "@/components/TextField";
import { useToast } from "@/components/Toast";
import { PROFESSION_OTHER_MAX, PROFESSIONS, professionLabel } from "@/data/professions";
import { useProfile } from "@/state/profile";
import { space } from "@/theme";

/** Settings → Profile: the photo and name clients see, what best describes them, and the sign-in email. */
export default function ProfileScreen() {
  const { displayName, profession, professionOther, updateProfile, setProfession } = useProfile();
  const { user } = useUser();
  const showToast = useToast();
  const email = user?.primaryEmailAddress?.emailAddress;
  const [name, setName] = useState(displayName);
  const trimmed = name.trim();
  const changed = trimmed !== displayName;

  const [picked, setPicked] = useState<Profession | undefined>(profession);
  const [other, setOther] = useState(professionOther ?? "");
  const otherWords = other.trim();
  const professionValid = picked !== undefined && (picked !== "OTHER" || otherWords.length > 0);
  const professionChanged = picked !== profession || (picked === "OTHER" && otherWords !== (professionOther ?? ""));

  return (
    <ScrollView
      className="flex-1 bg-paper"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.xl }}
    >
      <View className="mb-xl">
        <ProfilePhotoPicker />
      </View>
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

      <Text className="mb-md mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">
        What best describes you
      </Text>
      <OptionList options={PROFESSIONS} value={picked} onChange={setPicked} describe={(p) => professionLabel[p]} />
      {picked === "OTHER" && (
        <View className="mt-lg">
          <TextField
            label="In your own words"
            value={other}
            onChange={(text) => setOther(text.slice(0, PROFESSION_OTHER_MAX))}
            placeholder="e.g. Art therapist"
            autoCapitalize="sentences"
          />
        </View>
      )}
      <View className="mt-lg">
        <Button
          label="Save"
          variant="dark"
          fullWidth
          disabled={!professionValid || !professionChanged}
          onPress={() => {
            if (!picked) return;
            setProfession(picked, otherWords);
            showToast({ message: "Saved" });
          }}
        />
      </View>

      <Text className="mt-xxl font-body text-caption text-ink-faint">Email</Text>
      <Text className="mt-xs font-body text-body text-ink">{email || "Not set"}</Text>
    </ScrollView>
  );
}
