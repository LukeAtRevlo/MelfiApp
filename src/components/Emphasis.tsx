import type { ReactNode } from "react";
import { Text } from "react-native";

import { fonts } from "@/theme";

/**
 * The one italic word in a Lora heading: "Your diary, <Emphasis>your way</Emphasis>."
 * Uses an inline style because on web a nested Text's className loses to the parent's font.
 */
export function Emphasis({ children }: { children: ReactNode }) {
  return <Text style={{ fontFamily: fonts.displayItalic }}>{children}</Text>;
}
