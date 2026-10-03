import { router } from "expo-router";
import { CalendarDays, Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { OnboardingScreen } from "@/components/OnboardingScreen";
import { PROVIDERS, PROVIDER_NAMES, useCalendars, type CalendarProvider } from "@/state/calendars";
import { useProfile } from "@/state/profile";
import { colors } from "@/theme";

export default function Calendar() {
  const { connections, connect } = useCalendars();
  const { signInMethod } = useProfile();
  const anyConnected = connections.length > 0;

  // Someone who signed up with Google or Microsoft most likely keeps their diary there, so suggest it first
  const matched: CalendarProvider | undefined =
    signInMethod === "google" ? "google" : signInMethod === "microsoft" ? "outlook" : undefined;
  const ordered = matched ? [matched, ...PROVIDERS.filter((p) => p !== matched)] : PROVIDERS;

  return (
    <OnboardingScreen
      step={5}
      title={
        <>
          Bring in your <Emphasis>calendar</Emphasis>.
        </>
      }
      lead="melfi keeps your busy times free, so you're never double-booked. Sessions show as “melfi session” unless you choose otherwise."
      footer={
        <Button
          label={anyConnected ? "Continue" : "Skip for now"}
          variant={anyConnected ? "primary" : "quiet"}
          fullWidth
          onPress={() => router.push("/onboarding/done")}
        />
      }
    >
      {matched && (
        <Text className="mb-md font-body text-body text-ink-muted">
          You signed up with {signInMethod === "google" ? "Google" : "Microsoft"}. Connecting{" "}
          {PROVIDER_NAMES[matched].full} uses the same account and just asks for calendar access.
        </Text>
      )}
      <View className="overflow-hidden rounded-card border border-ink-line bg-white">
        {ordered.map((provider, i) => {
          const isConnected = connections.some((c) => c.provider === provider);
          const name = PROVIDER_NAMES[provider];
          return (
            <Pressable
              key={provider}
              // TODO: real sign-in with Google or Microsoft (see connect/[provider].tsx). Simulated for now.
              onPress={() => connect(provider)}
              disabled={isConnected}
              accessibilityRole="button"
              accessibilityLabel={isConnected ? `${name.full}, connected` : `Connect ${name.full}`}
              className={`min-h-16 flex-row items-center gap-md px-lg py-md active:bg-ink-wash ${
                i < ordered.length - 1 ? "border-b border-ink-line" : ""
              }`}
            >
              <CalendarDays color={colors.ink} size={20} strokeWidth={2} />
              <Text className="flex-1 font-body-bold text-body text-ink">{name.full}</Text>
              {isConnected ? (
                <View className="flex-row items-center gap-xs">
                  <Badge label="Synced" />
                  <Check color={colors.ink} size={18} strokeWidth={2.5} />
                </View>
              ) : (
                <Text className="font-body-bold text-body text-ink-muted">Connect</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </OnboardingScreen>
  );
}
