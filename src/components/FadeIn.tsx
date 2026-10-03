import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, Keyframe, ReduceMotion } from "react-native-reanimated";

import { motion } from "@/theme";

// Layout animations run on the UI thread and start hidden on the very first frame, so new content
// never flashes before it animates. With Reduce Motion on, content just appears. See DESIGN.md: motion.

const easing = Easing.bezier(...motion.easeOut);

const enterFrom = (x: number, y: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateX: x }, { translateY: y }] },
    100: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }], easing },
  })
    .duration(motion.duration.page)
    .reduceMotion(ReduceMotion.System);

/** Which way the content moved, so it can come in from that side */
export type FadeDirection = "forward" | "back" | "none";

const entering: Record<FadeDirection, ReturnType<typeof enterFrom>> = {
  // Later (or further right): comes in from the right, like turning a page
  forward: enterFrom(motion.slide, 0),
  back: enterFrom(-motion.slide, 0),
  none: enterFrom(0, motion.pageRise),
};

type FadeInProps = {
  children: ReactNode;
  /** Animates in again whenever this changes, e.g. the date shown. The content is rebuilt, so keep state outside it */
  trigger: string;
  /** Slide in from the side it moved towards; "none" fades and rises */
  direction?: FadeDirection;
  /** Reanimated views ignore className, so spacing goes here */
  style?: StyleProp<ViewStyle>;
};

/** Content that swaps in place (another date, another view) and animates in as it does. */
export function FadeIn({ children, trigger, direction = "none", style }: FadeInProps) {
  return (
    <Animated.View key={trigger} entering={entering[direction]} style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * For items in a list: each fades and rises a moment after the one before (DESIGN.md: stagger lists).
 * `order` is the item's position; `after` delays the whole list, e.g. to follow a heading.
 */
export function staggeredEntering(order: number, after = 0) {
  return enterFrom(0, motion.pageRise).delay(
    (Math.min(order, motion.staggerLimit) + after) * motion.duration.stagger,
  );
}

/** Which way a value moved, for `direction`: later strings (dates, tab order) count as forward */
export const directionBetween = (from: string, to: string, order?: readonly string[]): FadeDirection => {
  if (from === to) return "none";
  if (order) return order.indexOf(to) > order.indexOf(from) ? "forward" : "back";
  return to > from ? "forward" : "back";
};
