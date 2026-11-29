import { UserRound } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { pickProfilePhoto } from "@/lib/profilePhoto";
import { useProfile } from "@/state/profile";
import { colors } from "@/theme";

const PHOTO_SIZE = 72;

/**
 * The therapist's profile photo: a round picture (or a placeholder) with "Add a photo" or "Change photo"
 * and "Remove". Used in Settings → Profile and on the walkthrough's name step. Clients see the photo on
 * their booking page, so the copy says so.
 */
export function ProfilePhotoPicker() {
  const { photoUrl, setPhoto, removePhoto } = useProfile();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await action();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : fallback);
    } finally {
      setBusy(false);
    }
  };

  const choose = () =>
    run(async () => {
      const file = await pickProfilePhoto();
      if (file) await setPhoto(file);
    }, "We couldn't save that photo. Please try again.");

  return (
    <View>
      <View className="flex-row items-center gap-lg">
        <Pressable
          onPress={choose}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={photoUrl ? "Change your photo" : "Add a photo"}
          className="items-center justify-center overflow-hidden rounded-pill bg-yellow-light"
          style={{ width: PHOTO_SIZE, height: PHOTO_SIZE }}
        >
          {busy ? (
            <ActivityIndicator color={colors.ink} />
          ) : photoUrl ? (
            <Image source={{ uri: photoUrl }} style={{ width: PHOTO_SIZE, height: PHOTO_SIZE }} accessibilityIgnoresInvertColors />
          ) : (
            <UserRound color={colors.inkMuted} size={32} strokeWidth={1.75} />
          )}
        </Pressable>

        <View className="flex-1">
          <Pressable onPress={choose} disabled={busy} accessibilityRole="button" className="min-h-11 justify-center self-start">
            <Text className="font-body-bold text-body text-ink">
              {busy ? "Saving…" : photoUrl ? "Change photo" : "Add a photo"}
            </Text>
          </Pressable>
          <Text className="font-body text-caption text-ink-muted">Optional. Clients see it when they book.</Text>
          {photoUrl && !busy && (
            <Pressable
              onPress={() => run(removePhoto, "We couldn't remove your photo. Please try again.")}
              accessibilityRole="button"
              className="min-h-11 justify-center self-start"
            >
              <Text className="font-body text-body text-ink-muted underline">Remove photo</Text>
            </Pressable>
          )}
        </View>
      </View>

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-sm font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </View>
  );
}
