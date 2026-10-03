import { Search, X } from "lucide-react-native";
import { Pressable, TextInput, View } from "react-native";

import { colors, fonts } from "@/theme";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

/** A pill-shaped search box with a clear button once something is typed. */
export function SearchField({ value, onChange, placeholder }: SearchFieldProps) {
  return (
    <View className="min-h-12 flex-row items-center gap-sm rounded-pill border border-ink-line bg-white pl-lg">
      <Search color={colors.inkFaint} size={18} strokeWidth={2} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.inkFaint}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        returnKeyType="search"
        className="flex-1 py-md text-body text-ink"
        style={{ fontFamily: fonts.body }}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChange("")}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          className="h-11 w-11 items-center justify-center rounded-pill active:bg-ink-wash"
        >
          <X color={colors.inkMuted} size={18} strokeWidth={2} />
        </Pressable>
      ) : (
        <View className="w-lg" />
      )}
    </View>
  );
}
