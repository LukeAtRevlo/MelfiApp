import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow";
import { SheetScreen } from "@/components/SheetScreen";
import { formatDuration } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/** Sheet: the kinds of session clients can book. Each opens the session type sheet on top. */
export default function SessionTypesSheet() {
  const { schedule } = useSchedule();
  const { sessionTypes } = schedule;

  return (
    <SheetScreen
      title="Session types"
      footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}
    >
      <Text className="font-body text-body text-ink-soft">
        Clients choose one of these when they book. Your usual session is used to plan how many fit in a day.
      </Text>

      <View className="mt-lg overflow-hidden rounded-card border border-ink-line bg-white">
        {sessionTypes.map((type, i) => (
          <ListRow
            key={type.id}
            title={type.name}
            subtitle={i === 0 ? "Your usual session" : undefined}
            value={formatDuration(type.minutes)}
            onPress={() => router.push({ pathname: "/session-type/[id]", params: { id: type.id } })}
            accessibilityLabel={`${type.name}, ${formatDuration(type.minutes)}${i === 0 ? ", your usual session" : ""}`}
            last={i === sessionTypes.length - 1}
          />
        ))}
      </View>

      <Pressable
        onPress={() => router.push({ pathname: "/session-type/[id]", params: { id: "new" } })}
        accessibilityRole="button"
        className="mt-md min-h-14 flex-row items-center justify-center gap-xs rounded-row border border-dashed border-ink-line active:bg-ink-wash"
      >
        <Plus color={colors.ink} size={18} strokeWidth={2.25} />
        <Text className="font-body-bold text-body text-ink">Add a session type</Text>
      </Pressable>
    </SheetScreen>
  );
}
