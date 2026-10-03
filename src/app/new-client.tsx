import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import { looksLikeEmail } from "@/lib/auth";
import { useClients } from "@/state/clients";

/** What the backend accepts: digits, spaces, brackets, dashes and an optional leading + */
const looksLikePhone = (value: string) => /^\+?[\d\s()-]{6,20}$/.test(value.trim());

/**
 * Sheet: add a client. Their details go straight to the backend (stored encrypted there) and are
 * only held in memory on the phone.
 */
export default function NewClientSheet() {
  const { addClient } = useClients();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const emailError = email.trim() && !looksLikeEmail(email) ? "That email doesn't look quite right." : undefined;
  const phoneError = phone.trim() && !looksLikePhone(phone) ? "Use digits, spaces and an optional + only." : undefined;
  const canSave = !!firstName.trim() && !!lastName.trim() && looksLikeEmail(email) && !phoneError && !saving;

  const save = async () => {
    setSaving(true);
    setProblem(undefined);
    try {
      await addClient({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        ...(phone.trim() && { phone: phone.trim() }),
      });
      router.back();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "We couldn't add this client. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetScreen
      title="New client"
      footer={
        <>
          <Button label={saving ? "Adding…" : "Add client"} variant="dark" fullWidth disabled={!canSave} onPress={save} />
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <View className="gap-lg">
        <View className="flex-row gap-md">
          <View className="flex-1">
            <TextField label="First name" value={firstName} onChange={setFirstName} autoCapitalize="words" autoComplete="off" />
          </View>
          <View className="flex-1">
            <TextField label="Last name" value={lastName} onChange={setLastName} autoCapitalize="words" autoComplete="off" />
          </View>
        </View>
        <TextField
          label="Email"
          value={email}
          onChange={setEmail}
          error={emailError}
          hint="Used to send booking links and confirmations."
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="off"
        />
        <TextField
          label="Phone (optional)"
          value={phone}
          onChange={setPhone}
          error={phoneError}
          keyboardType="phone-pad"
          autoComplete="off"
        />
      </View>

      {problem && (
        <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
          {problem}
        </Text>
      )}
    </SheetScreen>
  );
}
