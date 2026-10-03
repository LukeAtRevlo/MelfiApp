import { router } from "expo-router";
import { MapPin } from "lucide-react-native";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";

/** Shown where a place is needed but none has been added yet. */
export function AddPlaceNotice() {
  return (
    <View className="rounded-card border border-ink-line bg-white p-lg">
      <Text className="font-body text-body text-ink-soft">
        Add a place where you see clients, like your practice or a video call.
      </Text>
      <View className="mt-md">
        <Button
          label="Add a place"
          variant="quiet"
          icon={MapPin}
          onPress={() => router.push({ pathname: "/place/[id]", params: { id: "new" } })}
        />
      </View>
    </View>
  );
}
