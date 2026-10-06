import { useAuth } from "@clerk/expo";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import Purchases, { LOG_LEVEL, type CustomerInfo } from "react-native-purchases";
import RevenueCatUI from "react-native-purchases-ui";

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

type Checked = { owner?: string; status: Exclude<SubscriptionStatus, "checking"> };

type SubscriptionContextValue = {
  status: SubscriptionStatus;
  /** Use what a paywall purchase or restore just returned, without waiting for RevenueCat to tell us */
  apply: (info: CustomerInfo) => void;
  /** Ask RevenueCat again, e.g. after a failed check */
  check: () => void;
  /** Restore purchases made on this Apple / Google account. True if that unlocked melfi */
  restore: () => Promise<boolean>;
  /** Open RevenueCat's Customer Center: change plan, cancel, get help */
  manage: () => Promise<void>;
  /** Development only: carry on without subscribing, e.g. in Expo Go where purchases are simulated */
  skipForTesting?: () => void;
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

/**
 * Whether the signed-in therapist has melfi (RevenueCat entitlement `melfi_individual`). Purchases
 * are linked to their Clerk user id, the same id the backend reads from the token, so the backend
 * can check it too (RevenueCat webhooks or REST API).
 */
export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [checked, setChecked] = useState<Checked>({ status: "inactive" });
  const [skipped, setSkipped] = useState(false);
  // The account RevenueCat is linked to, for answers that arrive later
  const linkedTo = useRef<string | undefined>(undefined);

  const record = useCallback((owner: string | undefined, info: CustomerInfo) => {
    if (owner) setChecked({ owner, status: isEntitled(info) ? "active" : "inactive" });
  }, []);

  const link = useCallback(
    (owner: string) => {
      configureOnce();
      linkedTo.current = owner;
      Purchases.logIn(owner)
        .then(({ customerInfo }) => record(owner, customerInfo))
        .catch(() =>
          // Couldn't reach RevenueCat: its last answer on the phone still counts
          Purchases.getCustomerInfo()
            .then((info) => record(owner, info))
            .catch(() => setChecked({ owner, status: "failed" })),
        );
    },
    [record],
  );

  // Signed in: link purchases to this account. Signed out: unlink, so the next person starts fresh
  useEffect(() => {
    if (!isLoaded) return;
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
    if (!apiKey) return;
    configureOnce();
    const listener = (info: CustomerInfo) => record(linkedTo.current, info);
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [record]);

  const mine = isSignedIn && checked.owner === userId ? checked.status : "checking";
  const status: SubscriptionStatus = __DEV__ && skipped && isSignedIn ? "active" : mine;

  const apply = useCallback((info: CustomerInfo) => record(linkedTo.current, info), [record]);

  const check = useCallback(() => {
    if (userId) link(userId);
  }, [userId, link]);

  const restore = useCallback(async () => {
    const info = await Purchases.restorePurchases();
    record(linkedTo.current, info);
    return isEntitled(info);
  }, [record]);

  const manage = useCallback(() => RevenueCatUI.presentCustomerCenter(), []);

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      status,
      apply,
      check,
      restore,
      manage,
      skipForTesting: __DEV__ ? () => setSkipped(true) : undefined,
    }),
    [status, apply, check, restore, manage],
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) throw new Error("useSubscription must be used inside SubscriptionProvider");
  return context;
}
