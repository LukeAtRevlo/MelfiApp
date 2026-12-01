import type { Tabs } from "expo-router";
import { Plus } from "lucide-react-native";
import { useEffect, useState, type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandDot } from "@/components/BrandDot";
import { press, tick } from "@/lib/haptics";
import { colors, maxTextScale, motion, radii, shadows, space } from "@/theme";

/** Quick enough that the label colour change keeps up with the highlight arriving */
const HIGHLIGHT_MS = 240;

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
  // The ink highlight slides from tab to tab (Reduce Motion: it just moves)
  const reduceMotion = useReducedMotion();
  const [rowWidth, setRowWidth] = useState(0);
  const tabWidth = rowWidth / state.routes.length;
  const highlightX = useSharedValue(0);
  useEffect(() => {
    const target = state.index * tabWidth;
    highlightX.value =
      reduceMotion || !tabWidth
        ? target
        : withTiming(target, { duration: HIGHLIGHT_MS, easing: Easing.bezier(...motion.easeOut) });
  }, [state.index, tabWidth, reduceMotion, highlightX]);
  const highlight = useAnimatedStyle(() => ({ transform: [{ translateX: highlightX.value }] }));

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 flex-row items-center gap-sm px-xl"
      style={{ bottom: bottomOffset(insets.bottom) }}
    >
      <View className="flex-1 rounded-pill bg-white p-xs" style={shadows.floating}>
        <View className="flex-row" onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: "absolute", top: 0, bottom: 0, left: 0, width: tabWidth, borderRadius: radii.pill, backgroundColor: colors.ink },
              highlight,
            ]}
          />
        )}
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
              // Until the bar has been measured, the active tab draws its own ink, as before
              className={`h-14 flex-1 items-center justify-center rounded-pill ${focused && !tabWidth ? "bg-ink" : ""}`}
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
