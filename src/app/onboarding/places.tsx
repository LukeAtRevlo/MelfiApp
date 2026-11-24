import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { TextField } from "@/components/TextField";
import { ToggleRow } from "@/components/ToggleRow";
import { useSchedule } from "@/state/schedule";

/**
 * Walkthrough: where they see clients, in person and/or by video. Comes before working hours,
 * because the backend saves hours with the places they're offered in.
 */
export default function Places() {
  const { schedule, addPlace } = useSchedule();
  const [inPerson, setInPerson] = useState(true);
  const [placeName, setPlaceName] = useState("");
  const [address, setAddress] = useState("");
  const [video, setVideo] = useState(true);
  const [videoName, setVideoName] = useState("Video call");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  // Came back to the walkthrough with places already added: nothing more to ask
  const alreadyHasPlaces = schedule.places.length > 0;

  const inPersonReady = !inPerson || (!!placeName.trim() && !!address.trim());
  const videoReady = !video || !!videoName.trim();
  const canContinue = alreadyHasPlaces || ((inPerson || video) && inPersonReady && videoReady && !saving);

  const next = async () => {
    if (alreadyHasPlaces) return router.push("/onboarding/hours");
    setSaving(true);
    setProblem(undefined);
    try {
      if (inPerson) await addPlace({ kind: "in-person", name: placeName.trim(), address: address.trim() });
      if (video) await addPlace({ kind: "remote", name: videoName.trim() });
      router.push("/onboarding/hours");
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "We couldn't save these places. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <OnboardingScreen
      step={3}
      title={
        <>
          Where do you see <Emphasis>clients</Emphasis>?
        </>
      }
      lead="Choose one or both. You can add more places later in Schedule."
      footer={<Button label={saving ? "Saving…" : "Continue"} fullWidth disabled={!canContinue} onPress={next} />}
    >
      {alreadyHasPlaces ? (
        <Text className="font-body text-body text-ink-soft">
          You&apos;ve added {schedule.places.map((p) => p.name).join(" and ")}. You can add more in Schedule.
        </Text>
      ) : (
        <View className="gap-lg">
          <View className="overflow-hidden rounded-card border border-ink-line bg-white">
            <ToggleRow title="In person" caption="A practice, clinic or room" value={inPerson} onChange={setInPerson} last />
          </View>
          {inPerson && (
            <View className="gap-md">
              <TextField
                label="Place name"
                value={placeName}
                onChange={setPlaceName}
                placeholder="For example, Harley Street, Room 2"
                autoCapitalize="words"
              />
              <TextField
                label="Address"
                value={address}
                onChange={setAddress}
                placeholder="For example, 1 Harley Street, London"
                hint="Shown to clients once they've booked."
                autoCapitalize="words"
                textContentType="fullStreetAddress"
              />
            </View>
          )}

          <View className="overflow-hidden rounded-card border border-ink-line bg-white">
            <ToggleRow title="Video call" caption="Zoom, Teams, or a phone call" value={video} onChange={setVideo} last />
          </View>
          {video && (
            <TextField
              label="What you call it"
              value={videoName}
              onChange={setVideoName}
              placeholder="For example, Zoom"
              autoCapitalize="words"
            />
          )}
        </View>
      )}

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </OnboardingScreen>
  );
}
