import { router } from "expo-router";
import { Clock, Plus } from "lucide-react-native";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { ListRow } from "@/components/ListRow";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { formatDuration } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/**
 * Walkthrough: the kinds of session they offer. Every new account is given "Session, 50 min" as soon
 * as it has access (see the schedule state), so most therapists just carry on; they can rename it,
 * change its length or add more, each in a sheet. Booking links need at least one.
 */
export default function Sessions() {
  const { schedule } = useSchedule();
  const types = schedule.sessionTypes;
  const hasTypes = types.length > 0;

  const open = (id: string) => router.push({ pathname: "/onboarding/session-type/[id]", params: { id } });

  return (
    <OnboardingScreen
      step={4}
      title={
        <>
          What sessions do you <Emphasis>offer</Emphasis>?
        </>
      }
      lead="Clients choose one when they book. Most therapists start with one, and you can add more any time."
      footer={
        <>
          <Button label="Continue" fullWidth disabled={!hasTypes} onPress={() => router.push("/onboarding/hours")} />
          {!hasTypes && (
            <Text className="text-center font-body text-caption text-ink-muted">
              Add at least one session type to carry on.
            </Text>
          )}
        </>
      }
    >
      {hasTypes && (
        <Text className="mb-sm font-body text-caption uppercase tracking-widest text-ink-muted">
          Your sessions · {types.length}
        </Text>
      )}
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        {types.map((type, i) => {
          const length = formatDuration(type.minutes);
          return (
            <ListRow
              key={type.id}
              leading={<Clock color={colors.inkMuted} size={20} strokeWidth={2} />}
              title={type.name}
              // The first is the usual one: booking links start with it
              subtitle={i === 0 ? `${length} · your usual` : length}
              onPress={() => open(type.id)}
              accessibilityLabel={`${type.name}, ${length}${i === 0 ? ", your usual session" : ""}. Edit`}
            />
          );
        })}
        <ListRow
          leading={<Plus color={colors.ink} size={20} strokeWidth={2} />}
          title={hasTypes ? "Add another session type" : "Add a session type"}
          onPress={() => open("new")}
          last
        />
      </View>
      {hasTypes && (
        <Text className="mt-md font-body text-caption text-ink-muted">
          Tap a session to rename it or change its length. Your usual session is the one booking links start with.
        </Text>
      )}
    </OnboardingScreen>
  );
}
