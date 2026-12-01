import type { Tabs } from "expo-router";
import { Plus } from "lucide-react-native";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandDot } from "@/components/BrandDot";
import { press, tick } from "@/lib/haptics";
import { colors, maxTextScale, shadows, space } from "@/theme";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0] & {
  /** The yellow plus button beside the tabs */
  onNewSession?: () => void;
};

/** Height of the pill itself: 56 tall tabs plus 4 padding top and bottom */
const TAB_BAR_HEIGHT = 64;

const bottomOffset = (safeBottom: number) => Math.max(safeBottom, space.md);

/** Bottom padding a scrolling screen needs so its last item clears the floating tab bar. */
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return bottomOffset(insets.bottom) + TAB_BAR_HEIGHT + space.lg;
}

/**
 * A white pill of tabs floating above the content, with the yellow new-session button beside it.
 * The active tab flips to ink.
 */
export function FloatingTabBar({ state, descriptors, navigation, insets, onNewSession }: TabBarProps) {
  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 flex-row items-center gap-sm px-xl"
      style={{ bottom: bottomOffset(insets.bottom) }}
    >
      <View className="flex-1 flex-row rounded-pill bg-white p-xs" style={shadows.floating}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = options.title ?? route.name;
          // A badge shows as melfi's small yellow dot, not a number; the count is read out instead
          const badge = options.tabBarBadge;
          const spokenLabel = badge ? `${label}, ${badge} ${badge === 1 ? "thing needs" : "things need"} you` : label;

          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              tick();
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={spokenLabel}
              className={`h-14 flex-1 items-center justify-center rounded-pill ${focused ? "bg-ink" : ""}`}
            >
              {options.tabBarIcon?.({ focused, color: focused ? colors.paper : colors.inkMuted, size: 20 })}
              {!!badge && <BrandDot size={9} style={{ position: "absolute", top: 8, right: "28%" }} />}
              <Text
                maxFontSizeMultiplier={maxTextScale}
                className={`mt-0.5 font-body text-caption ${focused ? "text-paper" : "text-ink-muted"}`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => {
          press();
          onNewSession?.();
        }}
        accessibilityRole="button"
        accessibilityLabel="New session"
        className="h-16 w-16 items-center justify-center rounded-pill bg-yellow active:bg-yellow-light"
        style={shadows.floating}
      >
        <Plus color={colors.ink} size={28} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}
