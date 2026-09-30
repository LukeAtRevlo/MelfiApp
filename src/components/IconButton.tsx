import type { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import { colors, shadows } from "@/theme";

type IconButtonProps = {
  icon: LucideIcon;
  /** Read out by screen readers; icon-only buttons always need one */
  label: string;
  onPress?: () => void;
};

/** A round white button holding one icon, lifted slightly off the page. */
export function IconButton({ icon: Icon, label, onPress }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center rounded-pill bg-white active:bg-ink-wash"
      style={shadows.card}
    >
      <Icon color={colors.ink} size={20} strokeWidth={2} />
    </Pressable>
  );
}
