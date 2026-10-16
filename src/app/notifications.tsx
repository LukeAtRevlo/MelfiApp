import { router } from "expo-router";
import { CalendarDays, CreditCard, Sparkles, type LucideIcon } from "lucide-react-native";
import { useEffect } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandDot } from "@/components/BrandDot";
import { Button } from "@/components/Button";
import { FadeIn, staggeredEntering } from "@/components/FadeIn";
import { useNotifications, type AppNotification, type NotificationKind } from "@/state/notifications";
import { useSubscription } from "@/state/subscription";
import { useViewDate } from "@/state/viewDate";
import { colors, space } from "@/theme";

const ICONS: Record<NotificationKind, LucideIcon> = {
  payment: CreditCard,
  trial: Sparkles,
  ending: CreditCard,
  "over-limit": CalendarDays,
};

/** Screen: things worth knowing, newest concerns first. Opening it marks them as read. */
export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { notifications, isUnseen, markAllSeen } = useNotifications();
  const { manage } = useSubscription();
  const { setViewDate } = useViewDate();

  // Read once they've been seen here; the dots stay on screen until next time, so new ones stand out
  useEffect(() => {
    return markAllSeen;
  }, [markAllSeen]);

  const action = (n: AppNotification) => {
    if (n.kind === "over-limit" && n.date) {
      const date = n.date;
      return {
        label: "See the day",
        onPress: () => {
          setViewDate(date);
          router.dismissTo("/");
        },
      };
    }
    return { label: n.kind === "payment" ? "Update payment" : "Manage subscription", onPress: () => manage().catch(() => {}) };
  };

  return (
    <ScrollView
      className="flex-1 bg-paper"
      contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + space.xxl }}
    >
      {notifications.length === 0 ? (
        <FadeIn trigger="empty">
          <Text className="font-display text-heading text-ink">{"You're all caught up."}</Text>
          <Text className="mt-sm font-body text-body text-ink-soft">
            {"We'll let you know here if a day gets busier than your limit, or if something needs your attention."}
          </Text>
        </FadeIn>
      ) : (
        <View className="gap-md">
          {notifications.map((n, i) => {
            const Icon = ICONS[n.kind];
            const { label, onPress } = action(n);
            const unseen = isUnseen(n.id);
            return (
              <Animated.View key={n.id} entering={staggeredEntering(i)}>
                <View className="rounded-card border border-ink-line bg-white p-lg">
                  <View className="flex-row items-start gap-md">
                    <Icon color={colors.ink} size={20} strokeWidth={2} />
                    <View className="flex-1">
                      <Text
                        accessibilityRole="header"
                        accessibilityLabel={unseen ? `New: ${n.title}` : n.title}
                        className="font-body-bold text-body text-ink"
                      >
                        {n.title}
                      </Text>
                      <Text className="mt-xs font-body text-body text-ink-soft">{n.body}</Text>
                    </View>
                    {unseen && <BrandDot size={10} style={{ marginTop: 6 }} />}
                  </View>
                  <View className="ml-xxxl mt-md">
                    <Button label={label} variant="quiet" onPress={onPress} />
                  </View>
                </View>
              </Animated.View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
