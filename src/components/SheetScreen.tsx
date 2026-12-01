import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrivacyCover } from "@/components/AppLockGate";
import { useAppLock } from "@/state/appLock";
import { space } from "@/theme";

type SheetScreenProps = {
  /** Left out when the content has its own heading */
  title?: string;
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
  // Sheets sit above the rest of the app, so they carry the app switcher's cover too (APP-29)
  const { covered } = useAppLock();

  return (
    <View className="bg-paper px-xl pt-xxl" style={{ paddingBottom: insets.bottom + space.lg }}>
      {title ? (
        <Text accessibilityRole="header" className="mb-lg font-display text-title text-ink">
          {title}
        </Text>
      ) : null}
      <View>{children}</View>
      {footer && <View className="mt-xl gap-sm">{footer}</View>}
      {covered && <PrivacyCover />}
    </View>
  );
}
