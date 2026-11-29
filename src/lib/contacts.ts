import { Contact, ContactField, requestPermissionsAsync } from "expo-contacts";

/** The details from one contact that the client form uses; empty strings where the contact has none */
export type PickedContact = { firstName: string; lastName: string; email: string; phone: string };

const FIELDS = [ContactField.GIVEN_NAME, ContactField.FAMILY_NAME, ContactField.FULL_NAME, ContactField.EMAILS, ContactField.PHONES] as const;

/**
 * Opens the phone's own contact picker. Only the one person chosen is read; melfi never reads the
 * address book as a whole. Resolves null if they cancel, or if the phone won't let us read the contact.
 *
 * The picker itself needs no permission. Some phones still need contacts permission to read the chosen
 * person's details, so on a refusal it's asked for once (with the wording in app.json), then tried again.
 */
export async function pickContact(): Promise<PickedContact | null> {
  const contact = await Contact.presentPicker();
  if (!contact) return null;

  let details;
  try {
    details = await contact.getDetails(FIELDS);
  } catch {
    const { granted } = await requestPermissionsAsync();
    if (!granted) return null;
    details = await contact.getDetails(FIELDS);
  }

  // Some contacts only have a full name ("Robin Baker"): split it at the last space
  let firstName = details.givenName?.trim() ?? "";
  let lastName = details.familyName?.trim() ?? "";
  if (!firstName && !lastName && details.fullName) {
    const full = details.fullName.trim();
    const space = full.lastIndexOf(" ");
    firstName = space > 0 ? full.slice(0, space) : full;
    lastName = space > 0 ? full.slice(space + 1) : "";
  }

  return {
    firstName,
    lastName,
    email: details.emails?.find((e) => e.address?.trim())?.address?.trim() ?? "",
    phone: details.phones?.find((p) => p.number?.trim())?.number?.trim() ?? "",
  };
}
