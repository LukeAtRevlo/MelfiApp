import { router, Tabs } from "expo-router";
import { CalendarDays, Sun, Users } from "lucide-react-native";
import { Easing } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { FloatingTabBar } from "@/components/FloatingTabBar";
import { InsightsIcon } from "@/components/InsightsIcon";
import { useInsights } from "@/state/insights";
import { colors, motion } from "@/theme";

export default function TabLayout() {
  // Tabs shift a little towards the side you're going as they fade in, with the tab bar's highlight
  // sliding the same way, so tabs feel like neighbours. Reduce Motion: they just switch
  const reduceMotion = useReducedMotion();
  // A small dot on Insights when something needs the therapist
  const { needsYouCount } = useInsights();

  return (
    <Tabs
      tabBar={(props) => (
        <FloatingTabBar
          {...props}
          onNewSession={() => router.push("/new-session")}
        />
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.paper },
        animation: reduceMotion ? "none" : "shift",
        transitionSpec: {
          animation: "timing",
          config: { duration: motion.duration.ui, easing: Easing.bezier(...motion.easeOut) },
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarIcon: ({ color, size }) => <Sun color={color} size={size} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: "Insights",
          tabBarIcon: ({ color, size }) => <InsightsIcon color={color} size={size} />,
          tabBarBadge: needsYouCount > 0 ? needsYouCount : undefined,
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: "Schedule",
          tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Clients",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} strokeWidth={2} />,
        }}
      />
    </Tabs>
  );
}
