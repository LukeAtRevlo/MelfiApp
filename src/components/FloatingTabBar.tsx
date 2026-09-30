import type { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, shadows, space } from "@/theme";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** Height of the pill itself: 56 tall tabs plus 4 padding top and bottom */
const TAB_BAR_HEIGHT = 64;

const bottomOffset = (safeBottom: number) => Math.max(safeBottom, space.md);

/** Bottom padding a scrolling screen needs so its last item clears the floating tab bar. */
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return bottomOffset(insets.bottom) + TAB_BAR_HEIGHT + space.lg;
}

/** A white pill floating above the content; the active tab flips to ink. */
export function FloatingTabBar({ state, descriptors, navigation, insets }: TabBarProps) {
  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 px-xl"
      style={{ bottom: bottomOffset(insets.bottom) }}
    >
      <View className="flex-row rounded-pill bg-white p-xs" style={shadows.floating}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = options.title ?? route.name;

          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              className={`h-14 flex-1 items-center justify-center rounded-pill ${focused ? "bg-ink" : ""}`}
            >
              {options.tabBarIcon?.({ focused, color: focused ? colors.paper : colors.inkMuted, size: 20 })}
              <Text className={`mt-0.5 font-body text-caption ${focused ? "text-paper" : "text-ink-muted"}`}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
