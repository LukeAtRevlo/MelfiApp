import { router, useLocalSearchParams } from "expo-router";
import { CalendarCheck, ChevronRight, Send, type LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { colors, shadows } from "@/theme";

function Choice(props: { icon: LucideIcon; title: string; caption: string; onPress: () => void }) {
  const Icon = props.icon;
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${props.title}. ${props.caption}`}
      className="flex-row items-center gap-lg rounded-card bg-white p-lg active:bg-ink-wash"
      style={shadows.card}
    >
      <View className="h-11 w-11 items-center justify-center rounded-pill bg-yellow">
        <Icon color={colors.ink} size={20} strokeWidth={2} />
      </View>
      <View className="flex-1">
        <Text className="font-display text-lead text-ink">{props.title}</Text>
        <Text className="mt-xs font-body text-caption text-ink-muted">{props.caption}</Text>
      </View>
      <ChevronRight color={colors.inkFaint} size={18} strokeWidth={2} />
    </Pressable>
  );
}

/** Sheet: book a time yourself, or send the client a link to pick one. `clientId` carries through. */
export default function NewSessionSheet() {
  const { clientId } = useLocalSearchParams<{ clientId?: string }>();
  const params = clientId ? { clientId } : {};

  return (
    <SheetScreen
      title="New session"
      footer={<Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />}
    >
      <View className="gap-md">
        <Choice
          icon={CalendarCheck}
          title="Book a session"
          caption="Choose the client, time and place yourself."
          onPress={() => router.replace({ pathname: "/book", params })}
        />
        <Choice
          icon={Send}
          title="Send a booking link"
          caption="Offer some days and places, and your client picks a time."
          onPress={() => router.replace({ pathname: "/booking-link", params })}
        />
      </View>
    </SheetScreen>
  );
}
