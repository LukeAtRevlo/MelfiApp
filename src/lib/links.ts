// Addresses on the melfi website (melfi.care). Booking-link addresses come from the backend.

/** The public website, e.g. "https://melfi.care". Set EXPO_PUBLIC_WEBSITE_URL in .env.local */
const WEBSITE_URL = (process.env.EXPO_PUBLIC_WEBSITE_URL ?? "https://melfi.care").replace(/\/+$/, "");

/** Required wherever a subscription is sold (App Store guideline 3.1.2) */
export const TERMS_URL = `${WEBSITE_URL}/terms`;
export const PRIVACY_URL = `${WEBSITE_URL}/privacy`;
