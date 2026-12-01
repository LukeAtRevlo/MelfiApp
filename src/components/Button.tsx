import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { colors, maxTextScale } from "@/theme";

type ButtonProps = {
  label: string;
  onPress?: () => void;
  /** primary: yellow, one per screen. dark: confirm actions. quiet: secondary actions. */
  variant?: "primary" | "dark" | "quiet";
  icon?: LucideIcon;
  /** Stretch across the container, for actions at the foot of a sheet or card */
  fullWidth?: boolean;
  disabled?: boolean;
};

const styles = {
  primary: { button: "bg-yellow active:bg-yellow-light", text: "text-ink", icon: colors.ink },
  dark: { button: "bg-ink active:bg-ink-soft", text: "text-paper", icon: colors.paper },
  quiet: { button: "bg-ink-wash active:bg-ink-line", text: "text-ink", icon: colors.ink },
} as const;

export function Button({ label, onPress, variant = "primary", icon: Icon, fullWidth = false, disabled = false }: ButtonProps) {
  const style = styles[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`min-h-12 flex-row items-center justify-center gap-xs rounded-pill px-lg ${fullWidth ? "self-stretch" : "self-start"} ${style.button} ${disabled ? "opacity-40" : ""}`}
    >
      {Icon && <Icon color={style.icon} size={18} strokeWidth={2.25} />}
      {/* "simple" stops Android measuring the label too narrow and hiding its last word ("Add a client" showed "Add a") */}
      <Text textBreakStrategy="simple" maxFontSizeMultiplier={maxTextScale} className={`font-body-bold text-body ${style.text}`}>
        {label}
      </Text>
    </Pressable>
  );
}
