import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, space } from "@/theme";

type BottomSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Shows a back arrow beside the title, for a second step inside the same sheet */
  onBack?: () => void;
  children: ReactNode;
  /** Pinned under the scrolling content, e.g. a Done button */
  footer?: ReactNode;
};

/**
 * A paper sheet that rises from the bottom over a dimmed screen. Tapping outside closes it.
 * Keep follow-up steps inside the same sheet (with onBack) rather than stacking sheets.
 */
export function BottomSheet({ visible, title, onClose, onBack, children, footer }: BottomSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onBack ?? onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          className="absolute bottom-0 left-0 right-0 top-0 bg-ink-faint"
        />
        <View
          accessibilityViewIsModal
          className="max-h-[85%] rounded-t-card bg-paper pt-md"
          style={{ paddingBottom: insets.bottom + space.lg }}
        >
          <View className="h-1 w-10 self-center rounded-pill bg-ink-line" />

          <View className="mt-lg flex-row items-center gap-sm px-xl">
            {onBack && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Back"
                className="-ml-sm h-11 w-11 items-center justify-center rounded-pill active:bg-ink-wash"
              >
                <ChevronLeft color={colors.ink} size={24} strokeWidth={2} />
              </Pressable>
            )}
            <Text accessibilityRole="header" className="flex-1 font-display text-title text-ink">
              {title}
            </Text>
          </View>

          <ScrollView className="mt-lg px-xl" contentContainerStyle={{ paddingBottom: space.lg }}>
            {children}
          </ScrollView>

          {footer && <View className="px-xl pt-sm">{footer}</View>}
        </View>
      </View>
    </Modal>
  );
}
