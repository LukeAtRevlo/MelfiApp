import { router } from "expo-router";
import { Link2, Lock } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { SheetScreen } from "@/components/SheetScreen";
import { TextField } from "@/components/TextField";
import type { Place } from "@/data/schedule";
import { joinAddress, splitAddress, type AddressParts } from "@/lib/address";
import { confirmWithWarning } from "@/lib/haptics";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

export type PlaceKind = Place["kind"];

const KINDS = [
  { value: "in-person", label: "In person" },
  { value: "remote", label: "Online" },
] as const;

/** Ways of meeting online; "other" asks for a name */
const ONLINE = [
  { value: "Zoom", label: "Zoom" },
  { value: "Microsoft Teams", label: "Microsoft Teams" },
  { value: "Google Meet", label: "Google Meet" },
  { value: "Phone call", label: "Phone call" },
  { value: "other", label: "Something else" },
] as const;
type OnlineChoice = (typeof ONLINE)[number]["value"];

/**
 * The sheet for one place, used from Schedule and from the walkthrough. `id` is the place to edit, or
 * "new" to add one. A new place with `kind` skips the "In person or online" choice.
 */
export function PlaceSheet({ id, kind }: { id: string; kind?: PlaceKind }) {
  const { schedule } = useSchedule();
  // The place as it was when the sheet opened: removing it takes it out of the list before the sheet
  // closes, and the sheet shouldn't turn into "New place" meanwhile
  const [existing] = useState(() => schedule.places.find((p) => p.id === id));

  if (existing) return <EditPlace place={existing} />;
  return <NewPlace kind={kind} />;
}

/** Saves, then closes the sheet; a calm message if it can't */
function useSave() {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setSaving(true);
    setProblem(undefined);
    try {
      await action();
      router.back();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : fallback);
    } finally {
      setSaving(false);
    }
  };
  return { saving, problem, run };
}

function NewPlace({ kind: fixedKind }: { kind?: PlaceKind }) {
  const { addPlace } = useSchedule();
  const [kind, setKind] = useState<PlaceKind>(fixedKind ?? "in-person");
  const [name, setName] = useState("");
  const [address, setAddress] = useState<AddressParts>({ street: "", town: "", postcode: "" });
  const [online, setOnline] = useState<OnlineChoice>("Zoom");
  const { saving, problem, run } = useSave();

  const isInPerson = kind === "in-person";
  const remoteName = online === "other" ? name.trim() : online;
  const canSave = !saving && (isInPerson ? !!name.trim() && addressReady(address) : !!remoteName);

  const save = () =>
    run(
      () =>
        addPlace(
          isInPerson
            ? { kind, name: name.trim(), address: joinAddress(address) }
            : { kind, name: remoteName },
        ),
      "We couldn't add this place. Please try again.",
    );

  return (
    <SheetScreen
      title={isInPerson ? "A room or practice" : "How you meet online"}
      footer={
        <>
          <Button
            label={saving ? "Adding…" : isInPerson || !remoteName ? "Add place" : `Add ${remoteName}`}
            variant="dark"
            fullWidth
            disabled={!canSave}
            onPress={save}
          />
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      {!fixedKind && (
        <View className="mb-xl">
          <ChoiceChips label="Kind" options={KINDS} selected={[kind]} onPress={setKind} />
        </View>
      )}

      {isInPerson ? (
        <View className="gap-lg">
          <TextField
            label="Name"
            value={name}
            onChange={setName}
            placeholder="For example, Brighton studio"
            hint="What you call it. Clients see this when they book."
            autoCapitalize="words"
          />
          <AddressFields value={address} onChange={setAddress} />
          <Note icon={<Lock color={colors.inkSoft} size={18} strokeWidth={2} />}>
            Clients only see the address once they&apos;ve booked.
          </Note>
        </View>
      ) : (
        <View className="gap-lg">
          <Text className="font-body text-body text-ink-soft">Pick what you use. Clients see it when they book.</Text>
          <ChoiceChips label="How you meet online" options={ONLINE} selected={[online]} onPress={setOnline} />
          {online === "other" && (
            <TextField
              label="What you call it"
              value={name}
              onChange={setName}
              placeholder="For example, WhatsApp video"
              autoCapitalize="words"
            />
          )}
          <Note icon={<Link2 color={colors.inkSoft} size={18} strokeWidth={2} />}>
            You send clients the joining link yourself, as you do now.
          </Note>
        </View>
      )}

      <Problem message={problem} />
    </SheetScreen>
  );
}

/** Rename it or change its address (its kind can't change), or remove it after asking. */
function EditPlace({ place }: { place: Place }) {
  const { editPlace, removePlace, canRemovePlace } = useSchedule();
  const [name, setName] = useState(place.name);
  const [address, setAddress] = useState<AddressParts>(() => splitAddress(place.address));
  const { saving, problem, run } = useSave();

  const isInPerson = place.kind === "in-person";
  const joined = joinAddress(address);
  const change = {
    ...(name.trim() !== place.name && { name: name.trim() }),
    ...(isInPerson && joined !== (place.address ?? "") && { address: joined }),
  };
  const changed = Object.keys(change).length > 0;
  const canSave = changed && !!name.trim() && (!isInPerson || addressReady(address)) && !saving;
  const removable = canRemovePlace(place.id);

  const save = () => run(() => editPlace(place.id, change), "We couldn't save this place. Please try again.");

  // Past sessions keep showing where they were; it just can't be used for new ones
  const confirmRemove = () =>
    confirmWithWarning(`Remove ${place.name}?`, "It won't be offered for new sessions. Past sessions still show it.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => run(() => removePlace(place.id), "We couldn't remove this place. Please try again."),
      },
    ]);

  return (
    <SheetScreen
      title={isInPerson ? "In person" : "Online"}
      footer={
        <>
          <Button label={saving ? "Saving…" : "Save"} variant="dark" fullWidth disabled={!canSave} onPress={save} />
          {removable && <Button label="Remove this place" variant="quiet" fullWidth disabled={saving} onPress={confirmRemove} />}
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <View className="gap-lg">
        <TextField label="Name" value={name} onChange={setName} autoCapitalize="words" />
        {isInPerson && <AddressFields value={address} onChange={setAddress} />}
      </View>

      {!removable && (
        <Text className="mt-lg font-body text-caption text-ink-muted">
          Your working hours need at least one place, so add another before removing this one.
        </Text>
      )}
      <Problem message={problem} />
    </SheetScreen>
  );
}

/** Enough to find it: the street, and a town or postcode */
const addressReady = (a: AddressParts) => !!a.street.trim() && (!!a.town.trim() || !!a.postcode.trim());

/** Three fields marked as an address, so the phone offers saved addresses above the keyboard */
function AddressFields({ value, onChange }: { value: AddressParts; onChange: (value: AddressParts) => void }) {
  const set = (part: keyof AddressParts) => (text: string) => onChange({ ...value, [part]: text });
  return (
    <View className="gap-md">
      <View>
        <Text className="font-body-bold text-body text-ink">Address</Text>
        <Text className="mt-xs font-body text-caption text-ink-muted">
          Your phone can fill this in from your saved addresses.
        </Text>
      </View>
      <TextField
        label="Building and street"
        value={value.street}
        onChange={set("street")}
        placeholder="For example, 4 Queen's Road"
        autoCapitalize="words"
        textContentType="fullStreetAddress"
        autoComplete="street-address"
      />
      <TextField
        label="Town or city"
        value={value.town}
        onChange={set("town")}
        autoCapitalize="words"
        textContentType="addressCity"
        autoComplete="postal-address-locality"
      />
      <TextField
        label="Postcode"
        value={value.postcode}
        onChange={set("postcode")}
        autoCapitalize="characters"
        autoCorrect={false}
        textContentType="postalCode"
        autoComplete="postal-code"
      />
    </View>
  );
}

/** A quiet grey box with an icon: reassurance, not a warning */
function Note({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View className="flex-row gap-md rounded-row bg-ink-wash px-lg py-md">
      <View className="pt-xs">{icon}</View>
      <Text className="flex-1 font-body text-caption text-ink-soft">{children}</Text>
    </View>
  );
}

function Problem({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text accessibilityLiveRegion="polite" className="mt-lg font-body-bold text-caption text-ink">
      {message}
    </Text>
  );
}
