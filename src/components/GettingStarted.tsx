import { router } from "expo-router";
import { Check, X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { usePersistedState } from "@/lib/storage";
import { useClients } from "@/state/clients";
import { useSessions } from "@/state/sessions";
import { colors } from "@/theme";

/** One step: a tick once it's done, otherwise a quiet button to do it */
function Step(props: { number: number; title: string; done: boolean; actionLabel: string; onAction: () => void }) {
  const { number, title, done, actionLabel, onAction } = props;
  return (
    <View className="flex-row items-start gap-md">
      <View
        collapsable={false}
        className={`h-7 w-7 items-center justify-center rounded-pill ${done ? "bg-ink" : "border border-ink-line"}`}
      >
        {done ? (
          <Check color={colors.paper} size={14} strokeWidth={3} />
        ) : (
          <Text className="font-body-bold text-caption text-ink">{number}</Text>
        )}
      </View>
      <View className="flex-1">
        <Text className={`font-body-bold text-body ${done ? "text-ink-faint line-through" : "text-ink"}`}>{title}</Text>
        {!done && (
          <View className="mt-sm">
            <Button label={actionLabel} variant="quiet" onPress={onAction} />
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * For a new account: the two things that make melfi useful, with a tick as each is done. Goes away
 * once both are, or when dismissed. Waits until clients and sessions have loaded, so it never flashes
 * up for someone who's already set up.
 */
export function GettingStarted() {
  const [dismissed, setDismissed, ready] = usePersistedState("melfi:getting-started-dismissed", false);
  const { clients, loaded: clientsLoaded } = useClients();
  const { upcomingSessions, weekStatus } = useSessions();

  const hasClient = clients.length > 0;
  const hasSession = upcomingSessions.length > 0;
  const known = ready && clientsLoaded && weekStatus(new Date()) === "loaded";
  if (!known || dismissed || (hasClient && hasSession)) return null;

  return (
    <View className="mx-xl mt-md rounded-card border border-ink-line bg-white p-lg">
      <View className="flex-row items-start justify-between gap-md">
        <Text accessibilityRole="header" className="flex-1 font-display text-lead text-ink">
          Getting started
        </Text>
        <Pressable
          onPress={() => setDismissed(true)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss getting started"
          hitSlop={12}
          className="-mr-xs -mt-xs h-8 w-8 items-center justify-center rounded-pill active:bg-ink-wash"
        >
          <X color={colors.inkMuted} size={18} strokeWidth={2} />
        </Pressable>
      </View>

      <View className="mt-lg gap-lg">
        <Step
          number={1}
          title="Add your first client"
          done={hasClient}
          actionLabel="Add a client"
          onAction={() => router.push("/new-client")}
        />
        <Step
          number={2}
          title="Book a session or send a booking link"
          done={hasSession}
          actionLabel="New session"
          onAction={() => router.push("/new-session")}
        />
      </View>
    </View>
  );
}
