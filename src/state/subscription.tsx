import { useAuth } from "@clerk/expo";
import { isRunningInExpoGo } from "expo";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Linking, Platform } from "react-native";
import Purchases, { LOG_LEVEL, type CustomerInfo } from "react-native-purchases";
import RevenueCatUI from "react-native-purchases-ui";

import { useApi } from "@/api/client";
import { getSubscription, type ApiSubscription } from "@/api/billing";
import { getMe } from "@/api/me";

/** The entitlement that unlocks melfi, as set up in RevenueCat */
export const ENTITLEMENT = "melfi_individual";

/**
 * "checking": asking RevenueCat (signing in, or just opened). "failed": couldn't find out.
 * RevenueCat keeps the last answer on the phone, so a subscriber stays in even when offline.
 */
export type SubscriptionStatus = "checking" | "active" | "inactive" | "failed";

const apiKey = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

let configured = false;

/**
 * Running inside Expo Go during development. RevenueCat can only show a placeholder paywall there and
 * purchases can't happen, so the paywall is skipped. Development builds still show the real paywall, and
 * release builds never run in Expo Go.
 */
const SKIP_IN_EXPO_GO = __DEV__ && isRunningInExpoGo();

/**
 * Where RevenueCat isn't used at all (so no keys are needed): Expo Go, and the web while developing
 * (web subscriptions are the website's job). Everyone signed in counts as subscribed there.
 */
const REVENUECAT_OFF = SKIP_IN_EXPO_GO || (__DEV__ && Platform.OS === "web");

/** Starts RevenueCat once. Purchases are linked to an account with logIn once someone signs in */
function configureOnce() {
  if (configured) return;
  if (!apiKey) {
    throw new Error("Add EXPO_PUBLIC_REVENUECAT_IOS_KEY and _ANDROID_KEY to .env.local (see .env.example), then restart Expo.");
  }
  void Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
  Purchases.configure({ apiKey });
  configured = true;
}

const isEntitled = (info: CustomerInfo) => info.entitlements.active[ENTITLEMENT] !== undefined;

/** Where someone bought melfi: decides where they manage it */
export type SubscriptionSource = "app-store" | "google-play" | "website" | "promotion" | "test" | "other";

const SOURCES: Record<string, SubscriptionSource> = {
  APP_STORE: "app-store",
  MAC_APP_STORE: "app-store",
  PLAY_STORE: "google-play",
  STRIPE: "website",
  RC_BILLING: "website",
  PADDLE: "website",
  PROMOTIONAL: "promotion",
  TEST_STORE: "test",
};

/** The backend's store names (GET /billing/subscription) */
const BACKEND_SOURCES: Record<string, SubscriptionSource> = {
  app_store: "app-store",
  mac_app_store: "app-store",
  play_store: "google-play",
  rc_billing: "website",
  stripe: "website",
  paddle: "website",
  promotional: "promotion",
  test_store: "test",
};

/** "the App Store", "Google Play", "the melfi website"…, for "Subscribed through …" */
export const describeSource = (source: SubscriptionSource) =>
  ({
    "app-store": "the App Store",
    "google-play": "Google Play",
    website: "the melfi website",
    promotion: "a melfi offer",
    test: "the test store",
    other: "melfi",
  })[source];

type Checked = {
  owner?: string;
  status: Exclude<SubscriptionStatus, "checking">;
  source?: SubscriptionSource;
  /** RevenueCat's link for managing this subscription wherever it was bought */
  managementURL?: string;
};

/** What the backend knows (it's told by RevenueCat's webhooks): renewal, trial and payment problems */
export type SubscriptionDetails = Pick<ApiSubscription, "expiresAt" | "isTrial" | "willRenew" | "billingIssue">;

type SubscriptionContextValue = {
  status: SubscriptionStatus;
  /** Where they subscribed, once active */
  source?: SubscriptionSource;
  /** Renewal date, trial, cancelled, payment problem: from the backend, once it has answered */
  details?: SubscriptionDetails;
  /** Use what a paywall purchase or restore just returned, without waiting for RevenueCat to tell us */
  apply: (info: CustomerInfo) => void;
  /** Ask RevenueCat again, e.g. after a failed check */
  check: () => void;
  /** Restore purchases made on this Apple / Google account. True if that unlocked melfi */
  restore: () => Promise<boolean>;
  /**
   * Change plan, cancel or get help, wherever they subscribed: RevenueCat's Customer Center for the App
   * Store and Google Play, the website's billing page for web subscriptions. Throws if there's nowhere to go
   */
  manage: () => Promise<void>;
  /** Development only: carry on without subscribing, e.g. in Expo Go where purchases are simulated */
  skipForTesting?: () => void;
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

/**
 * Whether the signed-in therapist has melfi. Purchases are linked to their **melfi id** (from GET /me), as
 * the backend expects, so RevenueCat's webhooks reach the right account. Access is granted when RevenueCat
 * on the phone (entitlement `melfi_individual`, instant after buying, works offline) **or** the backend
 * (GET /billing/subscription, the answer that counts on the server) says so.
 */
export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [checked, setChecked] = useState<Checked>({ status: "inactive" });
  const [skipped, setSkipped] = useState(false);
  const [backend, setBackend] = useState<{ owner?: string; subscription?: ApiSubscription }>({});
  const api = useApi();
  // The account RevenueCat is linked to, for answers that arrive later
  const linkedTo = useRef<string | undefined>(undefined);

  const record = useCallback((owner: string | undefined, info: CustomerInfo) => {
    if (!owner) return;
    const active = info.entitlements.active[ENTITLEMENT];
    setChecked({
      owner,
      status: active ? "active" : "inactive",
      source: active ? (SOURCES[active.store] ?? "other") : undefined,
      managementURL: info.managementURL ?? undefined,
    });
  }, []);

  /** Asks the backend what RevenueCat has told it */
  const refreshBackend = useCallback(
    (owner: string) =>
      getSubscription(api)
        .then((subscription) => setBackend({ owner, subscription }))
        .catch(() => {
          // Offline or not reachable: RevenueCat's answer on the phone still stands
        }),
    [api],
  );

  const link = useCallback(
    (owner: string) => {
      configureOnce();
      linkedTo.current = owner;
      // RevenueCat knows the therapist by their melfi id, which the backend's webhooks use
      getMe(api)
        .then((me) => Purchases.logIn(me.id))
        .then(({ customerInfo }) => record(owner, customerInfo))
        .catch(() =>
          // Couldn't reach melfi or RevenueCat: RevenueCat's last answer on the phone still counts
          Purchases.getCustomerInfo()
            .then((info) => record(owner, info))
            .catch(() => setChecked({ owner, status: "failed" })),
        );
      void refreshBackend(owner);
    },
    [api, record, refreshBackend],
  );

  // Signed in: link purchases to this account. Signed out: unlink, so the next person starts fresh
  useEffect(() => {
    if (!isLoaded || REVENUECAT_OFF) return;
    if (isSignedIn && userId) {
      link(userId);
      return;
    }
    if (configured && linkedTo.current) {
      linkedTo.current = undefined;
      Purchases.logOut().catch(() => {});
    }
  }, [isLoaded, isSignedIn, userId, link]);

  // Changes RevenueCat finds on its own (renewals, a purchase finishing, a refund)
  useEffect(() => {
    if (REVENUECAT_OFF) return;
    configureOnce();
    const listener = (info: CustomerInfo) => record(linkedTo.current, info);
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [record]);

  const mine = isSignedIn && checked.owner === userId ? checked : undefined;
  const fromBackend = isSignedIn && backend.owner === userId ? backend.subscription : undefined;
  const status: SubscriptionStatus =
    (REVENUECAT_OFF || (__DEV__ && skipped)) && isSignedIn
      ? "active"
      : fromBackend?.hasAccess
        ? "active"
        : (mine?.status ?? "checking");
  const source =
    mine?.source ?? (fromBackend?.hasAccess && fromBackend.store ? (BACKEND_SOURCES[fromBackend.store] ?? "other") : undefined);
  const managementURL = fromBackend?.managementUrl ?? mine?.managementURL;
  const details = useMemo<SubscriptionDetails | undefined>(
    () =>
      fromBackend?.hasAccess
        ? {
            expiresAt: fromBackend.expiresAt,
            isTrial: fromBackend.isTrial,
            willRenew: fromBackend.willRenew,
            billingIssue: fromBackend.billingIssue,
          }
        : undefined,
    [fromBackend],
  );

  // After a purchase or restore: show it straight away, then pick up the backend's copy once RevenueCat
  // has told it (usually a few seconds)
  const apply = useCallback(
    (info: CustomerInfo) => {
      record(linkedTo.current, info);
      const owner = linkedTo.current;
      if (owner) [3000, 10000].forEach((ms) => setTimeout(() => void refreshBackend(owner), ms));
    },
    [record, refreshBackend],
  );

  // Clears RevenueCat's few-minute cache first, so a subscription just bought on the website shows up
  const check = useCallback(() => {
    if (!userId) return;
    // (link also asks the backend again)
    Purchases.invalidateCustomerInfoCache()
      .catch(() => {})
      .finally(() => link(userId));
  }, [userId, link]);

  const restore = useCallback(async () => {
    const info = await Purchases.restorePurchases();
    apply(info);
    return isEntitled(info);
  }, [apply]);

  const manage = useCallback(async () => {
    // Bought in a store: RevenueCat's Customer Center handles changes, cancelling and refunds there
    if (source === "app-store" || source === "google-play" || source === "test") {
      await RevenueCatUI.presentCustomerCenter();
      return;
    }
    // Bought on the website (or elsewhere): its own billing page
    if (managementURL) {
      await Linking.openURL(managementURL);
      return;
    }
    throw new Error("No subscription to manage here");
  }, [source, managementURL]);

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      status,
      source,
      details,
      apply,
      check,
      restore,
      manage,
      skipForTesting: __DEV__ ? () => setSkipped(true) : undefined,
    }),
    [status, source, details, apply, check, restore, manage],
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) throw new Error("useSubscription must be used inside SubscriptionProvider");
  return context;
}
