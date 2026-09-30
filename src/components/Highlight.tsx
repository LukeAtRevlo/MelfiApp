import { Text, View } from "react-native";

import { highlight } from "@/theme";

type HighlightProps = {
  children: string;
  /** Text classes to match the surrounding sentence (styles don't inherit through the inline View) */
  className?: string;
};

/**
 * Marker-pen highlight: a yellow band behind the lower part of the text.
 * Use inside a Text for the single most important fact in a card. Keep it short: it won't wrap.
 */
export function Highlight({ children, className }: HighlightProps) {
  return (
    <View>
      <View
        className="absolute -left-0.5 -right-0.5 bottom-1"
        style={{ height: `${highlight.coverage * 100}%`, backgroundColor: highlight.color }}
      />
      <Text className={className}>{children}</Text>
    </View>
  );
}
