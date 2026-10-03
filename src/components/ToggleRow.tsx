import { Text, View } from "react-native";

import { Toggle } from "@/components/Toggle";

type ToggleRowProps = {
  title: string;
  /** What switching it on or off means, in one short sentence */
  caption?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  last?: boolean;
};

/** A row in a grouped card: title and caption on the left, a toggle on the right. */
export function ToggleRow({ title, caption, value, onChange, last }: ToggleRowProps) {
  return (
    <View className={`min-h-16 flex-row items-center gap-md px-lg py-md ${last ? "" : "border-b border-ink-line"}`}>
      <View className="flex-1">
        <Text className="font-body-bold text-body text-ink">{title}</Text>
        {caption && <Text className="mt-0.5 font-body text-caption text-ink-muted">{caption}</Text>}
      </View>
      <Toggle value={value} onChange={onChange} label={title} />
    </View>
  );
}
