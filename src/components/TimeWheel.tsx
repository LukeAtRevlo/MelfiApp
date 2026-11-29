import { useEffect, useRef } from "react";
import { Pressable, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, {
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { formatTime } from "@/lib/dates";
import { tick } from "@/lib/haptics";
import { colors, fonts, fontSizes } from "@/theme";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
/** Items above and below the centre, so the first and last times can sit in the middle */
const PAD = (VISIBLE_ITEMS - 1) / 2;
/** If a drag ends without a flick, wait this long for any snap before taking the time under the band */
const SETTLE_MS = 80;
/** The time in the band is shown at title size; the rest at lead size, scaled from it */
const SMALL_SCALE = fontSizes.lead / fontSizes.title;

type TimeWheelProps = {
  /** Minutes since midnight, in order */
  options: number[];
  value: number;
  onChange: (time: number) => void;
  /** e.g. "From", read out by screen readers */
  label: string;
  /** How each value reads; times ("09:00") unless given, e.g. formatDuration for lengths ("50 min") */
  format?: (value: number) => string;
};

/** One time on the wheel: fades and shrinks with distance from the band, on the UI thread as it scrolls. */
function WheelItem(props: {
  time: number;
  index: number;
  offset: SharedValue<number>;
  onPress: () => void;
  format: (value: number) => string;
}) {
  const { time, index, offset, onPress, format } = props;

  const style = useAnimatedStyle(() => {
    const distance = Math.abs(offset.get() / ITEM_HEIGHT - index);
    return {
      opacity: interpolate(distance, [0, 1, 2], [1, 0.55, 0.25], "clamp"),
      transform: [{ scale: interpolate(distance, [0, 1], [1, SMALL_SCALE], "clamp") }],
    };
  });

  return (
    <Pressable onPress={onPress} importantForAccessibility="no" style={{ height: ITEM_HEIGHT, justifyContent: "center" }}>
      {/* Reanimated components ignore className, so the type is styled directly */}
      <Animated.Text
        style={[{ fontFamily: fonts.display, fontSize: fontSizes.title, color: colors.ink, textAlign: "center" }, style]}
      >
        {format(time)}
      </Animated.Text>
    </Pressable>
  );
}

/**
 * A scroll wheel of times (or, with `format`, other values such as session lengths). The native scroll
 * view does the moving and snapping; a value is only chosen once the wheel comes to rest, so it never
 * pulls against your finger. Tapping a value moves to it.
 * Screen readers get it as an adjustable control: swipe up or down to change.
 */
export function TimeWheel({ options, value, onChange, label, format = formatTime }: TimeWheelProps) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const index = Math.max(0, options.indexOf(value));
  const offset = useSharedValue(index * ITEM_HEIGHT);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Latest props for handlers that fire after scrolling ends
  const latest = useRef({ value, options, onChange });
  useEffect(() => {
    latest.current = { value, options, onChange };
  });

  const scrollToIndex = (i: number, animated: boolean) => scrollRef.current?.scrollTo({ y: i * ITEM_HEIGHT, animated });

  // Follow changes from outside, e.g. the end wheel moving when the start changes
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: false });
  }, [index, options.length, scrollRef]);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // The time under the band, so a light tick can mark each one the wheel passes
  const centred = useSharedValue(index);

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
    const i = Math.round(event.contentOffset.y / ITEM_HEIGHT);
    if (i !== centred.get()) {
      centred.set(i);
      scheduleOnRN(tick);
    }
  });

  /** The wheel has stopped: take the time under the band */
  const commit = (y: number) => {
    clearTimeout(settleTimer.current);
    const { options: current, value: chosen, onChange: change } = latest.current;
    const i = Math.min(current.length - 1, Math.max(0, Math.round(y / ITEM_HEIGHT)));
    if (current[i] !== chosen) change(current[i]);
  };

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => commit(event.nativeEvent.contentOffset.y);

  // A slow drag let go without a flick may not snap with momentum: take the time once it's still
  const onScrollEndDrag = () => {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => commit(offset.get()), SETTLE_MS);
  };

  // A flick is coming: let it finish rather than taking a time mid-way
  const onMomentumScrollBegin = () => clearTimeout(settleTimer.current);

  const step = (by: number) => {
    const next = options[Math.min(options.length - 1, Math.max(0, index + by))];
    if (next !== value) onChange(next);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === "increment" ? 1 : -1)}
      style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS }}
    >
      {/* The band marking the chosen time */}
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 rounded-row bg-ink-wash"
        style={{ top: ITEM_HEIGHT * PAD, height: ITEM_HEIGHT }}
      />
      <Animated.ScrollView
        ref={scrollRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollBegin={onMomentumScrollBegin}
        onMomentumScrollEnd={onMomentumScrollEnd}
        onLayout={() => scrollToIndex(index, false)}
        contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * PAD }}
      >
        {options.map((time, i) => (
          <WheelItem
            key={time}
            time={time}
            index={i}
            offset={offset}
            format={format}
            onPress={() => {
              scrollToIndex(i, true);
              if (time !== latest.current.value) onChange(time);
            }}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}
