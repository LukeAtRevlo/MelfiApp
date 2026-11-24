import { useEffect } from "react";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { BrandDot } from "@/components/BrandDot";

/** One breath in, then out: slow and calm */
const HALF_BREATH_MS = 2_000;

type BreathingDotProps = {
  size: number;
};

/**
 * The melfi dot, breathing slowly: it grows and brightens, then softens, while something is being worked
 * out (APP-19). With Reduce Motion on it simply sits still at full size.
 */
export function BreathingDot({ size }: BreathingDotProps) {
  const reduceMotion = useReducedMotion();
  const breath = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      breath.value = 1;
      return;
    }
    breath.value = withRepeat(
      withTiming(1, { duration: HALF_BREATH_MS, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    return () => cancelAnimation(breath);
  }, [reduceMotion, breath]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.45 * breath.value,
    transform: [{ scale: 0.72 + 0.28 * breath.value }],
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, style]} accessibilityElementsHidden importantForAccessibility="no">
      <BrandDot size={size} />
    </Animated.View>
  );
}
