import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SOCIAL_METHODS, type SocialMethod } from "@/lib/auth";

type SocialSignInProps = {
  onSelect: (method: SocialMethod) => void;
};

/**
 * Google and Microsoft sign-in (Apple is switched off for now), with an "or" divider before the email option.
 * When wiring up Clerk: Apple and Google use native hooks (useSignInWithApple, useSignInWithGoogle);
 * Microsoft uses the browser flow (useSSO with strategy "oauth_microsoft"). Each brand has button
 * rules, so swap these for expo-apple-authentication's AppleAuthenticationButton and branded
 * Google and Microsoft buttons.
 */
export function SocialSignIn({ onSelect }: SocialSignInProps) {
  return (
    <View className="gap-sm">
      {SOCIAL_METHODS.map(({ method, label }, i) => (
        <Button
          key={method}
          label={label}
          variant={i === 0 ? "dark" : "quiet"}
          fullWidth
          onPress={() => onSelect(method)}
        />
      ))}

      <View className="my-md flex-row items-center gap-md" importantForAccessibility="no-hide-descendants">
        <View className="h-px flex-1 bg-ink-line" />
        <Text className="font-body text-caption text-ink-faint">or use your email</Text>
        <View className="h-px flex-1 bg-ink-line" />
      </View>
    </View>
  );
}
