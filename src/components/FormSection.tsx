import type { ReactNode } from "react";
import { Text, View } from "react-native";

/** One part of a longer form: a small uppercase label, then its content. Content sets its own side padding. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-xxl">
      <Text accessibilityRole="header" className="mb-md px-xl font-body text-caption uppercase tracking-wider text-ink-faint">
        {title}
      </Text>
      {children}
    </View>
  );
}
