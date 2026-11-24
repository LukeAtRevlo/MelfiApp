import { router, Tabs } from "expo-router";
import { CalendarDays, Sun, Users } from "lucide-react-native";
import { Easing, type ColorValue } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { FloatingTabBar } from "@/components/FloatingTabBar";
import { useInsights } from "@/state/insights";
import { brandPaths, colors, motion } from "@/theme";

/** The melfi dot's shape as the Insights tab icon, in the tab's own colour */
function InsightsIcon({ color, size }: { color: ColorValue; size: number }) {
  return (
    <Svg width={size} height={size} viewBox={brandPaths.dot.viewBox}>
      <Path d={brandPaths.dot.d} fill={color} transform="translate(2.5 2.5) scale(0.75)" />
    </Svg>
  );
}

export default function TabLayout() {
  // Tabs cross-fade natively, so the new tab never flashes in before fading (DESIGN.md: pages and tabs)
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
        animation: reduceMotion ? "none" : "fade",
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
