import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { Easing, FadeInUp, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, motion, space } from "@/theme";
import { CALENDAR_SYNC_ENABLED } from "@/lib/features";

/** Steps with a progress bar: name, profession, places, sessions, hours, capacity, and calendar once built */
const ONBOARDING_STEPS = CALENDAR_SYNC_ENABLED ? 7 : 6;

type OnboardingScreenProps = {
  /** 1-based step for the progress bar; omit on the welcome and done screens */
  step?: number;
  /** Shown above the title, e.g. the logo or the heart */
  hero?: ReactNode;
  title: ReactNode;
  lead?: string;
  children?: ReactNode;
  /** Buttons pinned to the bottom, in thumb reach */
  footer: ReactNode;
  /** Show the back arrow (not on the first screen) */
  canGoBack?: boolean;
};

// Reanimated views ignore className, so their spacing uses style with theme values.

/** Fade in and rise, staggered, as DESIGN.md's motion section describes. Skipped with Reduce Motion. */
const rise = (order: number) =>
  FadeInUp.duration(motion.duration.entrance)
    .delay(order * motion.duration.stagger)
    .easing(Easing.bezier(...motion.easeOut))
    .reduceMotion(ReduceMotion.System);

/** One step of the sign-up walkthrough: progress, a Lora question, a short lead, the answer, and actions. */
export function OnboardingScreen({ step, hero, title, lead, children, footer, canGoBack = true }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  // After signing in or subscribing, the walkthrough's history starts afresh, so there may be nothing behind
  const showBack = canGoBack && router.canGoBack();

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-paper">
      <View className="min-h-11 flex-row items-center gap-md px-lg" style={{ marginTop: insets.top + space.sm }}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            className="h-11 w-11 items-center justify-center rounded-pill active:bg-ink-wash"
          >
            <ChevronLeft color={colors.ink} size={24} strokeWidth={2} />
          </Pressable>
        ) : (
          <View className="w-11" />
        )}
        {step !== undefined && (
          <View
            accessible
            accessibilityLabel={`Step ${step} of ${ONBOARDING_STEPS}`}
            className="flex-1 flex-row gap-xs pr-xl"
          >
            {Array.from({ length: ONBOARDING_STEPS }, (_, i) => (
              <View key={i} className={`h-1 flex-1 rounded-pill ${i < step ? "bg-ink" : "bg-ink-line"}`} />
            ))}
          </View>
        )}
      </View>

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.xxl, paddingBottom: space.xl }}
      >
        {hero && (
          <Animated.View entering={rise(0)} style={{ marginBottom: space.xxl }}>
            {hero}
          </Animated.View>
        )}
        <Animated.View entering={rise(0)}>
          {/* pb-sm: room for descenders, like the tails of an italic Lora "f" or "y", so the lead doesn't cover them */}
          <Text accessibilityRole="header" className="font-display text-heading text-ink pb-sm">
            {title}
          </Text>
        </Animated.View>
        {lead && (
          <Animated.View entering={rise(1)}>
            <Text className="mt-md font-body text-lead text-ink-soft">{lead}</Text>
          </Animated.View>
        )}
        {children && (
          <Animated.View entering={rise(2)} style={{ marginTop: space.xxl }}>
            {children}
          </Animated.View>
        )}
      </ScrollView>

      <View className="gap-sm px-xl pt-md" style={{ paddingBottom: insets.bottom + space.lg }}>
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}
