import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import type { Profession } from "@/api/me";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { OptionList } from "@/components/OptionList";
import { TextField } from "@/components/TextField";
import { PROFESSION_OTHER_MAX, PROFESSIONS, professionLabel } from "@/data/professions";
import { useProfile } from "@/state/profile";

/** ONB-11: what best describes the therapist. Optional, so it can be skipped. */
export default function ProfessionStep() {
  const { profession: saved, professionOther: savedOther, setProfession: setSavedProfession } = useProfile();
  // Starts from an earlier answer, e.g. coming back to this step
  const [profession, setProfession] = useState<Profession | undefined>(saved);
  const [other, setOther] = useState(savedOther ?? "");
  const otherWords = other.trim();
  const ready = profession !== undefined && (profession !== "OTHER" || otherWords.length > 0);

  const goOn = () => router.push("/onboarding/places");

  const next = () => {
    if (!profession) return;
    // Saved in the background like the rest of onboarding: a slow connection shouldn't hold them up
    setSavedProfession(profession, otherWords);
    goOn();
  };

  return (
    <OnboardingScreen
      step={2}
      title={
        <>
          What best <Emphasis>describes</Emphasis> you?
        </>
      }
      lead="So melfi can use words that fit your work."
      footer={
        <>
          <Button label="Continue" fullWidth disabled={!ready} onPress={next} />
          <Button label="Skip" variant="quiet" fullWidth onPress={goOn} />
        </>
      }
    >
      <OptionList
        options={PROFESSIONS}
        value={profession}
        onChange={setProfession}
        describe={(p) => professionLabel[p]}
      />
      {profession === "OTHER" && (
        <View className="mt-lg">
          <TextField
            label="In your own words"
            value={other}
            onChange={(text) => setOther(text.slice(0, PROFESSION_OTHER_MAX))}
            placeholder="e.g. Art therapist"
            autoCapitalize="sentences"
            returnKeyType="done"
            onSubmitEditing={() => ready && next()}
          />
        </View>
      )}
    </OnboardingScreen>
  );
}
