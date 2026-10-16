import type { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import { BrandDot } from "@/components/BrandDot";
import { colors, shadows } from "@/theme";

type IconButtonProps = {
  icon: LucideIcon;
  /** Read out by screen readers; icon-only buttons always need one */
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  /** A small yellow dot in the corner, e.g. for something unread. Say so in the label too */
  dot?: boolean;
};

/** A round white button holding one icon, lifted slightly off the page. */
export function IconButton({ icon: Icon, label, onPress, disabled = false, dot = false }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      className={`h-11 w-11 items-center justify-center rounded-pill bg-white active:bg-ink-wash ${disabled ? "opacity-40" : ""}`}
      style={disabled ? undefined : shadows.card}
    >
      <Icon color={colors.ink} size={20} strokeWidth={2} />
      {dot && <BrandDot size={10} style={{ position: "absolute", top: 9, right: 10 }} />}
    </Pressable>
  );
}
