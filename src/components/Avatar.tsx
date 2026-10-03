import { Text, View } from "react-native";

import { initials } from "@/data/clients";

/** A client's initials in a soft circle. Decorative: the name is always shown beside it. */
export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const large = size === "lg";

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={`items-center justify-center rounded-pill bg-ink-wash ${large ? "h-16 w-16" : "h-11 w-11"}`}
    >
      <Text className={`text-ink ${large ? "font-display text-title" : "font-body-bold text-body"}`}>
        {initials(name)}
      </Text>
    </View>
  );
}
