import { router, useLocalSearchParams } from "expo-router";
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
 * Sheet: add a client, or edit one when given their `id`. Their details go straight to the backend
 * (stored encrypted there) and are only held in memory on the phone.
 */
export default function ClientFormSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { addClient, editClient, clientById } = useClients();
  // Editing when given an id: start from their details as they are now
  const [existing] = useState(() => clientById(id));
  const [firstName, setFirstName] = useState(existing?.firstName ?? "");
  const [lastName, setLastName] = useState(existing?.lastName ?? "");
  const [email, setEmail] = useState(existing?.email ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const emailError = email.trim() && !looksLikeEmail(email) ? "That email doesn't look quite right." : undefined;
  const phoneError = phone.trim() && !looksLikePhone(phone) ? "Use digits, spaces and an optional + only." : undefined;
  // Only what's different is sent when editing; "" removes a phone number
  const change = existing
    ? {
        ...(firstName.trim() !== existing.firstName && { firstName: firstName.trim() }),
        ...(lastName.trim() !== existing.lastName && { lastName: lastName.trim() }),
        ...(email.trim().toLowerCase() !== existing.email && { email: email.trim() }),
        ...(phone.trim() !== (existing.phone ?? "") && { phone: phone.trim() }),
      }
    : undefined;
  const changed = !change || Object.keys(change).length > 0;
  const canSave = changed && !!firstName.trim() && !!lastName.trim() && looksLikeEmail(email) && !phoneError && !saving;

  const save = async () => {
    setSaving(true);
    setProblem(undefined);
    try {
      if (existing && change) {
        await editClient(existing.id, change);
        router.back();
        return;
      }
      await addClient({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        ...(phone.trim() && { phone: phone.trim() }),
      });
      router.back();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "We couldn't save this client. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetScreen
      title={existing ? "Edit client" : "New client"}
      footer={
        <>
          <Button
            label={saving ? "Saving…" : existing ? "Save changes" : "Add client"}
            variant="dark"
            fullWidth
            disabled={!canSave}
            onPress={save}
          />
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
