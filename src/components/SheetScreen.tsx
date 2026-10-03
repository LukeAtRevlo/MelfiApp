import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { space } from "@/theme";

type SheetScreenProps = {
  title: string;
  children: ReactNode;
  /** Actions at the foot of the sheet, e.g. a Done button */
  footer?: ReactNode;
};

/**
 * The content of a native form sheet (routes shown with `presentation: "formSheet"`).
 * The sheet sizes itself to this content, so don't use flex: 1 inside it.
 * Titles live here rather than in a header, which Android doesn't support in sheets.
 */
export function SheetScreen({ title, children, footer }: SheetScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View className="bg-paper px-xl pt-xxl" style={{ paddingBottom: insets.bottom + space.lg }}>
      <Text accessibilityRole="header" className="font-display text-title text-ink">
        {title}
      </Text>
      <View className="mt-lg">{children}</View>
      {footer && <View className="mt-xl gap-sm">{footer}</View>}
    </View>
  );
}
