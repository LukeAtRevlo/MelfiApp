// /billing/subscription: what RevenueCat has told the backend (by webhook) about the therapist's subscription.
// The backend's answer is what counts for anything the server protects.

import type { ApiClient } from "@/api/client";

export type ApiSubscription = {
  entitlement: string | null;
  /** Use this to unlock paid features */
  hasAccess: boolean;
  /** When access ends or renews (UTC); null if never subscribed or it never expires */
  expiresAt: string | null;
  isTrial: boolean;
  /** false once cancelled: access continues until expiresAt */
  willRenew: boolean;
  /** Payment failing and the store retrying; access usually continues for a grace period */
  billingIssue: boolean;
  /** "app_store", "play_store", "rc_billing" (web), "promotional"… */
  store: string | null;
  productId: string | null;
  /** Where to manage or cancel; can be null */
  managementUrl: string | null;
  isSandbox: boolean;
};

export const getSubscription = (api: ApiClient) => api.get<ApiSubscription>("/billing/subscription");
