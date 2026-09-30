import { LinearGradient } from "expo-linear-gradient";
import { Pressable, Text } from "react-native";

import { colors, fonts, gradients, radii, shadows, space } from "@/theme";

type InsightCardProps = {
  /** Small label above the message, e.g. "Week look-ahead" */
  label: string;
  /** One or two calm sentences */
  message: string;
  /** A short phrase within `message`, shown in yellow Lora italic */
  highlight?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** The screen's most important insight: a warm ink gradient card with paper text and one yellow action. */
export function InsightCard({ label, message, highlight, actionLabel, onAction }: InsightCardProps) {
  const at = highlight ? message.indexOf(highlight) : -1;

  return (
    <LinearGradient
      colors={gradients.insight}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radii.card, padding: space.xl }, shadows.lifted]}
    >
      <Text className="font-body text-caption text-paper-soft">{label}</Text>
      <Text className="mt-sm font-body text-lead text-paper">
        {highlight && at >= 0 ? (
          <>
            {message.slice(0, at)}
            <Text style={{ fontFamily: fonts.displayItalic, color: colors.yellow }}>{highlight}</Text>
            {message.slice(at + highlight.length)}
          </>
        ) : (
          message
        )}
      </Text>

      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          className="mt-lg min-h-11 items-center justify-center self-start rounded-pill bg-yellow px-xl active:bg-yellow-light"
        >
          <Text className="font-body-bold text-body text-ink">{actionLabel}</Text>
        </Pressable>
      )}
    </LinearGradient>
  );
}
