// Switches for features that are built but not ready for real use yet.

/**
 * Google and Outlook calendar sync. The screens exist, but connecting is still simulated (made-up busy
 * times), so it's hidden until real sync is built: no onboarding step, no prompts or rows, and no busy
 * times on Today or in booking. Set to true to bring it all back.
 */
export const CALENDAR_SYNC_ENABLED = false;

/**
 * Clients cancelling or moving their own booking. Not built on the backend yet, so the cancellation-notice
 * setting (which promises it) is hidden: showing it would promise something that doesn't exist.
 * Set to true once clients can cancel through their booking link.
 */
export const CLIENT_CANCELLING_ENABLED = false;
