import { View } from "react-native";

/** Above this many sessions a day, segments would be too thin to read, so the bar fills smoothly instead */
const MAX_SEGMENTS = 6;

/**
 * How full a day is against the daily limit, used in the week strip and the week view.
 * A fixed-width bar, so it fits under its day whatever the daily limit.
 * One segment per session of capacity (a free day reads as an empty track), or a smooth fill for
 * larger limits. Sessions past capacity extend the bar in yellow after a small gap.
 * With no daily limit (null) there's nothing to measure against, so there's no bar.
 */
export function CapacityBar({ count, capacity }: { count: number; capacity: number | null }) {
  if (capacity === null) return null;
  const isOver = count > capacity;

  return (
    <View className="mt-sm flex-row items-center">
      {capacity <= MAX_SEGMENTS ? (
        <View className="w-7 flex-row gap-0.5">
          {Array.from({ length: capacity }, (_, i) => (
            <View key={i} className={`h-1 flex-1 rounded-pill ${i < count ? "bg-ink" : "bg-ink-line"}`} />
          ))}
        </View>
      ) : (
        <View className="h-1 w-7 overflow-hidden rounded-pill bg-ink-line">
          <View className="h-1 rounded-pill bg-ink" style={{ width: `${Math.min(count / capacity, 1) * 100}%` }} />
        </View>
      )}
      {isOver && <View className="ml-1 h-1 w-2 rounded-pill bg-yellow" />}
    </View>
  );
}
