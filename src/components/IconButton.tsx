import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { BrandDot } from "@/components/BrandDot";
import { colors, maxTextScale, shadows } from "@/theme";

type IconButtonProps = {
  icon: LucideIcon;
  /** Read out by screen readers; icon-only buttons always need one */
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  /** A small yellow dot in the corner, e.g. for something unread. Say so in the label too */
  dot?: boolean;
  /** A small ink count in the corner, e.g. unread updates; hidden at 0. Say so in the label too */
  badge?: number;
};

/** A round white button holding one icon, lifted slightly off the page. */
export function IconButton({ icon: Icon, label, onPress, disabled = false, dot = false, badge = 0 }: IconButtonProps) {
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
      {badge > 0 && (
        <View
          importantForAccessibility="no-hide-descendants"
          className="absolute -right-xs -top-xs min-w-5 items-center rounded-pill border-2 border-paper bg-ink px-xs"
        >
          <Text maxFontSizeMultiplier={maxTextScale} className="font-body-bold text-caption text-paper">
            {badge > 99 ? "99+" : badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
