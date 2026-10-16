import { Text, TextInput, View, type TextInputProps } from "react-native";

import { colors, fonts } from "@/theme";

type TextFieldProps = Omit<TextInputProps, "style" | "value" | "onChange" | "onChangeText"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Help text under the field */
  hint?: string;
  /** What went wrong, shown under the field in place of the hint and read out straight away */
  error?: string;
};

/** "Phone (optional)" → "phone-optional": a stable id for automated tests (see .maestro/) */
const testIdFor = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A labelled text box: caption label above, large Lexend text inside a white row. */
export function TextField({ label, value, onChange, hint, error, ...inputProps }: TextFieldProps) {
  return (
    <View>
      <Text className="mb-sm font-body text-caption text-ink-faint">{label}</Text>
      <TextInput
        testID={testIdFor(label)}
        {...inputProps}
        value={value}
        onChangeText={onChange}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.inkFaint}
        className={`min-h-14 rounded-row border bg-white px-lg text-lead text-ink ${error ? "border-ink" : "border-ink-line"}`}
        style={{ fontFamily: fonts.body }}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" className="mt-sm font-body-bold text-caption text-ink">
          {error}
        </Text>
      ) : (
        hint && <Text className="mt-sm font-body text-caption text-ink-muted">{hint}</Text>
      )}
    </View>
  );
}
