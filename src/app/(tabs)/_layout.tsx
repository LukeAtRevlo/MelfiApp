import { router, Tabs } from "expo-router";
import { CalendarDays, Sun, Users } from "lucide-react-native";
import { Easing } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { FloatingTabBar } from "@/components/FloatingTabBar";
import { colors, motion } from "@/theme";

export default function TabLayout() {
  // Tabs cross-fade natively, so the new tab never flashes in before fading (DESIGN.md: pages and tabs)
  const reduceMotion = useReducedMotion();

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
