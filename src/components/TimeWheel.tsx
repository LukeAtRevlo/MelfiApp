import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

import { formatTime } from "@/lib/dates";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
/** Items above and below the centre, so the first and last times can sit in the middle */
const PAD = (VISIBLE_ITEMS - 1) / 2;
/** How long scrolling must pause before the wheel settles on a time */
const SETTLE_MS = 120;

type TimeWheelProps = {
  /** Minutes since midnight, in order */
  options: number[];
  value: number;
  onChange: (time: number) => void;
  /** e.g. "From", read out by screen readers */
  label: string;
};

/**
 * A scroll wheel of times. It settles on the nearest time when scrolling stops, and tapping a time
 * scrolls to it. Screen readers get it as an adjustable control: swipe up or down to change.
 */
export function TimeWheel({ options, value, onChange, label }: TimeWheelProps) {
  const scrollRef = useRef<ScrollView>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ value, options, onChange });
  useEffect(() => {
    latest.current = { value, options, onChange };
  });

  const index = Math.max(0, options.indexOf(value));
  // While the wheel is moving, the time under the band; otherwise the chosen value
  const [scrollCentre, setScrollCentre] = useState<number | null>(null);
  const centre = scrollCentre ?? index;

  const scrollToIndex = (i: number, animated: boolean) =>
    scrollRef.current?.scrollTo({ y: i * ITEM_HEIGHT, animated });

  // Follow changes from outside, e.g. the end wheel moving when the start changes
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: false });
  }, [index, options.length]);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { options: current } = latest.current;
    const i = Math.min(current.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT)));
    setScrollCentre(i);

    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      scrollToIndex(i, true);
      if (current[i] !== latest.current.value) latest.current.onChange(current[i]);
      setScrollCentre(null);
    }, SETTLE_MS);
  };

  const step = (by: number) => {
    const next = options[Math.min(options.length - 1, Math.max(0, index + by))];
    if (next !== value) onChange(next);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: formatTime(value) }}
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
      <ScrollView
        ref={scrollRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onLayout={() => scrollToIndex(index, false)}
        contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * PAD }}
      >
        {options.map((time, i) => {
          const distance = Math.abs(i - centre);
          return (
            <Pressable
              key={time}
              onPress={() => scrollToIndex(i, true)}
              importantForAccessibility="no"
              className="items-center justify-center"
              style={{ height: ITEM_HEIGHT, opacity: distance === 0 ? 1 : distance === 1 ? 0.55 : 0.25 }}
            >
              <Text className={`font-display text-ink ${distance === 0 ? "text-title" : "text-lead"}`}>
                {formatTime(time)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
