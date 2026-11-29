import { router } from "expo-router";
import { MapPin, Video } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { BrandDot } from "@/components/BrandDot";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { ListRow } from "@/components/ListRow";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import type { PlaceKind } from "@/components/PlaceForm";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

const TILES = [
  { kind: "in-person", title: "In person", caption: "A room, clinic or practice", Icon: MapPin, bg: "bg-yellow" },
  { kind: "remote", title: "Online", caption: "Video or a phone call", Icon: Video, bg: "bg-mint" },
] as const;

/**
 * Walkthrough: where they see clients. Any number of rooms, and how they meet online, each added in a
 * sheet; the list grows as they add. Comes before working hours, because the backend saves hours with
 * the places they're offered in, so at least one is needed to carry on.
 */
export default function Places() {
  const { schedule } = useSchedule();
  const places = schedule.places;
  const hasPlaces = places.length > 0;

  const add = (kind: PlaceKind) => router.push({ pathname: "/onboarding/place/[id]", params: { id: "new", kind } });
  const edit = (id: string) => router.push({ pathname: "/onboarding/place/[id]", params: { id } });

  return (
    <OnboardingScreen
      step={3}
      title={
        <>
          Where do you see <Emphasis>clients</Emphasis>?
        </>
      }
      lead="Add each place you work. Clients choose from these when they book."
      footer={
        <>
          <Button
            label="Continue"
            fullWidth
            disabled={!hasPlaces}
            onPress={() => router.push("/onboarding/sessions")}
          />
          {!hasPlaces && (
            <Text className="text-center font-body text-caption text-ink-muted">Add at least one place to carry on.</Text>
          )}
        </>
      }
    >
      <View className="flex-row gap-md">
        {TILES.map(({ kind, title, caption, Icon, bg }) => (
          <Pressable
            key={kind}
            onPress={() => add(kind)}
            accessibilityRole="button"
            accessibilityLabel={`Add a place: ${title}`}
            accessibilityHint={caption}
            className={`flex-1 gap-xs rounded-card bg-white p-lg active:bg-ink-wash ${
              hasPlaces ? "border border-ink-line" : "border-2 border-ink"
            }`}
          >
            <View className={`mb-xs h-10 w-10 items-center justify-center rounded-pill ${bg}`}>
              <Icon color={colors.ink} size={20} strokeWidth={2} />
            </View>
            <Text className="font-body-bold text-body text-ink">{title}</Text>
            <Text className="font-body text-caption text-ink-muted">{caption}</Text>
            {!hasPlaces && <Text className="mt-sm font-body-bold text-body text-ink">+ Add</Text>}
          </Pressable>
        ))}
      </View>

      {hasPlaces ? (
        <View className="mt-xxl">
          <Text className="mb-sm font-body text-caption uppercase tracking-widest text-ink-muted">
            Your places · {places.length}
          </Text>
          <View className="overflow-hidden rounded-card border border-ink-line bg-white">
            {places.map((place, i) => {
              const Icon = place.kind === "remote" ? Video : MapPin;
              return (
                <ListRow
                  key={place.id}
                  leading={<Icon color={colors.inkMuted} size={20} strokeWidth={2} />}
                  title={place.name}
                  subtitle={place.address ?? "Online · you send clients the link"}
                  onPress={() => edit(place.id)}
                  accessibilityLabel={`${place.name}, ${place.kind === "remote" ? "online" : "in person"}. Edit`}
                  last={i === places.length - 1}
                />
              );
            })}
          </View>
          <Text className="mt-md font-body text-caption text-ink-muted">
            Addresses are only shown to clients once they&apos;ve booked. You can change places any time in Schedule.
          </Text>
        </View>
      ) : (
        <View className="mt-xl items-center gap-sm rounded-card border border-dashed border-ink-line p-xl">
          <BrandDot size={28} />
          <Text className="font-body-bold text-body text-ink">No places yet</Text>
          <Text className="text-center font-body text-caption text-ink-soft">
            Add the room you work from, how you meet online, or both. You can add more later in Schedule.
          </Text>
        </View>
      )}
    </OnboardingScreen>
  );
}
