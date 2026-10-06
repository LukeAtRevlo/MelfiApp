// Addresses on the melfi website (melfi.care), where clients book.

/** The public website, e.g. "https://melfi.care". Set EXPO_PUBLIC_WEBSITE_URL in .env.local */
export const WEBSITE_URL = (process.env.EXPO_PUBLIC_WEBSITE_URL ?? "https://melfi.care").replace(/\/+$/, "");

/** A client's booking page for a link token: https://melfi.care/b/<token> */
export const bookingPageUrl = (token: string) => `${WEBSITE_URL}/b/${token}`;

/** Required wherever a subscription is sold (App Store guideline 3.1.2) */
export const TERMS_URL = `${WEBSITE_URL}/terms`;
export const PRIVACY_URL = `${WEBSITE_URL}/privacy`;
