// A place's address is one line on the server ("4 Queen's Road, Brighton BN1 3XE"). The app asks for it as
// three fields, which the phone's autofill can fill in, and joins them when saving.

export type AddressParts = { street: string; town: string; postcode: string };

/** A full UK postcode, e.g. "BN1 3XE" or "SW1A1AA" (any case, the space optional) */
const POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/i;
/** A UK postcode at the end of a line */
const TRAILING_POSTCODE = /[\s,]+([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i;

/** "bn13xe" → "BN1 3XE". Anything that isn't a full postcode is just trimmed and capitalised */
export function tidyPostcode(postcode: string): string {
  const trimmed = postcode.trim().toUpperCase();
  const match = POSTCODE.exec(trimmed);
  return match ? `${match[1]} ${match[2]}` : trimmed;
}

/** Whether it looks like a full UK postcode. Only a hint: the address is saved either way */
export const isPostcode = (postcode: string) => POSTCODE.test(postcode.trim());

/** Street, town and postcode → "4 Queen's Road, Brighton BN1 3XE", skipping any that are blank */
export function joinAddress({ street, town, postcode }: AddressParts): string {
  const end = [town.trim(), tidyPostcode(postcode)].filter(Boolean).join(" ");
  return [street.trim(), end].filter(Boolean).join(", ");
}

/**
 * The other way, to edit a saved address. The postcode is found at the end, the town is the part before
 * it after the last comma, and everything else is the street. An address typed as one line before
 * there were three fields may not split neatly, but joining the parts again gives back the same text.
 */
export function splitAddress(address: string | undefined): AddressParts {
  let rest = (address ?? "").trim();
  let postcode = "";
  const match = TRAILING_POSTCODE.exec(rest) ?? (POSTCODE.test(rest) ? ["", rest] : null);
  if (match) {
    postcode = tidyPostcode(match[1]);
    rest = rest.slice(0, rest.length - match[0].length).trim();
  }
  const comma = rest.lastIndexOf(",");
  if (comma === -1) return { street: rest, town: "", postcode };
  return { street: rest.slice(0, comma).trim(), town: rest.slice(comma + 1).trim(), postcode };
}
