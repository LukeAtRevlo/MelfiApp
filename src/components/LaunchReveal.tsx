import { useEffect } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { colors } from "@/theme";

const wordmark = require("../../assets/splash-icon-yellow.png");

/** A breath on the splash before it moves, then the slide itself. Under a second in all */
const HOLD_MS = 120;
const SLIDE_MS = 650;
const FADE_MS = 220;
/** DESIGN.md's easing: fast start, soft landing */
const EASE = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Opening melfi: the yellow splash (APP-22), drawn again exactly where the phone's own splash was,
 * slides up and away like a curtain, the wordmark lifting a little faster, to show the app beneath.
 * With Reduce Motion on it just fades. Never blocks a tap: it ignores touches while it goes.
 */
export function LaunchReveal({ onDone }: { onDone: () => void }) {
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      HOLD_MS,
      withTiming(1, { duration: reduceMotion ? FADE_MS : SLIDE_MS, easing: EASE }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
  }, [progress, reduceMotion, onDone]);

  const curtain = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: 1 - progress.value }
      : { transform: [{ translateY: -height * progress.value }] },
  );
  const mark = useAnimatedStyle(() =>
    reduceMotion
      ? {}
      : {
          opacity: 1 - progress.value * 0.8,
          transform: [{ translateY: -height * 0.12 * progress.value }, { scale: 1 - 0.06 * progress.value }],
        },
  );

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.curtain, curtain]}
    >
      <Animated.Image source={wordmark} resizeMode="contain" style={[styles.wordmark, mark]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Same colour and size as the phone's splash (app.json: #ffe100, imageWidth 200), so the handover is invisible
  curtain: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.yellow,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2000,
    elevation: 2000,
  },
  wordmark: { width: 200, height: 200 },
});
