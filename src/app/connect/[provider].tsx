import { router, useLocalSearchParams } from "expo-router";
import { CalendarCheck, CalendarPlus, Lock, type LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { PROVIDERS, PROVIDER_NAMES, useCalendars, type CalendarProvider } from "@/state/calendars";
import { colors } from "@/theme";

function Point({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <View className="flex-row gap-md">
      <View className="h-9 w-9 items-center justify-center rounded-pill bg-ink-wash">
        <Icon color={colors.ink} size={18} strokeWidth={2} />
      </View>
      <Text className="flex-1 font-body text-body text-ink-soft">{children}</Text>
    </View>
  );
}

/** Sheet: what connecting a calendar does, before handing over to Google or Microsoft to sign in. */
export default function ConnectCalendarSheet() {
  const params = useLocalSearchParams<{ provider: string }>();
  const provider: CalendarProvider = PROVIDERS.includes(params.provider as CalendarProvider)
    ? (params.provider as CalendarProvider)
    : "google";
  const { connect } = useCalendars();
  const name = PROVIDER_NAMES[provider];

  const signIn = () => {
    // TODO: real sign-in. Use expo-auth-session to get consent from Google or Microsoft, then
    // exchange and keep the tokens on the melfi backend (never on the device). Simulated for now.
    connect(provider);
    router.back();
  };

  return (
    <SheetScreen
      title={`Connect ${name.full}`}
      footer={
        <>
          <Button label={`Continue with ${name.short}`} variant="primary" fullWidth onPress={signIn} />
          <Button label="Not now" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <View className="gap-lg">
        <Point icon={CalendarCheck}>Busy times in this calendar are kept free, so you&apos;re never double-booked.</Point>
        <Point icon={CalendarPlus}>Your melfi sessions can appear in this calendar too.</Point>
        <Point icon={Lock}>
          Sessions show as “melfi session”. Client names stay out of your calendar unless you choose to add them.
        </Point>
      </View>
    </SheetScreen>
  );
}
