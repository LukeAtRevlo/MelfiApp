import { router } from "expo-router";
import { MapPin, Plus, Video } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { SheetScreen } from "@/components/SheetScreen";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/** Sheet: where sessions can happen. Each opens the place sheet on top. */
export default function PlacesSheet() {
  const { schedule } = useSchedule();
  const { places } = schedule;

  return (
    <SheetScreen
      title="Places"
      footer={
        <Button
          label="Done"
          variant="dark"
          fullWidth
          onPress={() => router.back()}
        />
      }
    >
      <Text className="font-body text-body text-ink-soft">
        Where you see clients. You can offer some or all of these when you send
        a booking link.
      </Text>

      {places.length > 0 && (
        <View className="mt-lg overflow-hidden rounded-card border border-ink-line bg-white">
          {places.map((place, i) => {
            const Icon = place.kind === "remote" ? Video : MapPin;
            const kind = place.kind === "remote" ? "Video call" : "In person";
            return (
              <ListRow
                key={place.id}
                leading={
                  <Icon color={colors.inkMuted} size={20} strokeWidth={2} />
                }
                title={place.name}
                subtitle={place.address ?? kind}
                onPress={() =>
                  router.push({
                    pathname: "/place/[id]",
                    params: { id: place.id },
                  })
                }
                accessibilityLabel={`${place.name}, ${kind}`}
                last={i === places.length - 1}
              />
            );
          })}
        </View>
      )}

      <Pressable
        onPress={() =>
          router.push({ pathname: "/place/[id]", params: { id: "new" } })
        }
        accessibilityRole="button"
        className="mt-md min-h-14 flex-row items-center justify-center gap-xs rounded-row border border-dashed border-ink-line active:bg-ink-wash"
      >
        <Plus color={colors.ink} size={18} strokeWidth={2.25} />
        <Text className="font-body-bold text-body text-ink">Add a place</Text>
      </Pressable>
    </SheetScreen>
  );
}
