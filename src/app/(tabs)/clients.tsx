import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/components/Badge";
import { space } from "@/theme";

export default function ClientsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-paper px-xl" style={{ paddingTop: insets.top + space.xxl }}>
      <Badge label="Coming soon" />
      <Text className="mt-md font-display text-heading text-ink">Clients.</Text>
      <Text className="mt-sm font-body text-lead text-ink-soft">Everyone you work with, here soon.</Text>
    </View>
  );
}
