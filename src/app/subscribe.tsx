import { useClerk } from "@clerk/expo";
import { Check, CloudOff } from "lucide-react-native";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from "react-native";
import Purchases, { PURCHASES_ERROR_CODE, type PurchasesError, type PurchasesPackage } from "react-native-purchases";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/components/Badge";
import { BrandHeart } from "@/components/BrandDot";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { TextLink } from "@/components/TextLink";
import { success } from "@/lib/haptics";
import { PRIVACY_URL, TERMS_URL } from "@/lib/links";
import {
  billingPeriod,
  freeTrial,
  perMonthWords,
  planName,
  priceWords,
  storeName,
  trialLength,
  trialWords,
} from "@/lib/plans";
import { useSubscription } from "@/state/subscription";
import { colors, shadows, space } from "@/theme";

/** What melfi gives them, in a few calm lines */
const BENEFITS = [
  "Working hours, buffers and a daily limit that protect your energy",
  "Book sessions in seconds, or send a client a private booking link",
  "Gentle weekly insights, written from your schedule only",
  "Your clients' details kept private and secure",
];

type Plans = { status: "loading" } | { status: "failed" } | { status: "ready"; packages: PurchasesPackage[] };

const isPurchasesError = (e: unknown): e is PurchasesError =>
  typeof e === "object" && e !== null && "code" in e && "userCancelled" in e;

/** One plan to choose: name, price and any trial. The chosen one flips to ink; a yearly plan is marked best value */
function PlanOption(props: { pkg: PurchasesPackage; selected: boolean; bestValue: boolean; onPress: () => void }) {
  const { pkg, selected, bestValue, onPress } = props;
  const trial = freeTrial(pkg);
  const perMonth = perMonthWords(pkg);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[planName(pkg), priceWords(pkg), perMonth, trial && trialWords(trial)].filter(Boolean).join(", ")}
      // Both states keep a press style: NativeWind loses styles when one is added or removed
      className={`rounded-card p-lg ${selected ? "bg-ink active:bg-ink-soft" : "border border-ink-line bg-white active:bg-ink-wash"}`}
    >
      <View className="flex-row items-center justify-between gap-sm">
        <Text className={`font-body-bold text-body ${selected ? "text-paper" : "text-ink"}`}>{planName(pkg)}</Text>
        {bestValue && <Badge label="Best value" tone="emphasis" />}
      </View>
      <Text className={`mt-xs font-display text-lead ${selected ? "text-paper" : "text-ink"}`}>{priceWords(pkg)}</Text>
      {(perMonth || trial) && (
        <Text className={`mt-xs font-body text-caption ${selected ? "text-paper-soft" : "text-ink-muted"}`}>
          {[perMonth, trial && trialWords(trial)].filter(Boolean).join(" · ")}
        </Text>
      )}
    </Pressable>
  );
}

/**
 * Shown straight after signing in to anyone without a trial or subscription (before the walkthrough, so the
 * trial covers setting up), and whenever access ends: melfi's own paywall. Plans, prices and trials come
 * from RevenueCat's current offering (in the customer's currency), and buying goes through the App Store or
 * Google Play. Subscribing or restoring carries on to the walkthrough or the diary straight away (the root layout's guards switch over).
 * Covers what the stores require: price and period, auto-renewal, how to cancel, Terms, Privacy, Restore.
 */
export default function SubscribeScreen() {
  const insets = useSafeAreaInsets();
  const { status, apply, check, restore, skipForTesting } = useSubscription();
  const { signOut } = useClerk();

  const [plans, setPlans] = useState<Plans>({ status: "loading" });
  const [chosenId, setChosenId] = useState<string>();
  const [busy, setBusy] = useState<"buying" | "restoring">();
  const [problem, setProblem] = useState<string>();

  const loadPlans = useCallback(() => {
    Purchases.getOfferings()
      .then((offerings) => {
        // The current offering; RevenueCat's first offering is called "default" if none is marked current
        const offering = offerings.current ?? offerings.all.default;
        const packages = offering?.availablePackages ?? [];
        setPlans(packages.length ? { status: "ready", packages } : { status: "failed" });
      })
      .catch(() => setPlans({ status: "failed" }));
  }, []);

  useEffect(() => {
    if (status === "inactive") loadPlans();
  }, [status, loadPlans]);

  const retry = () => {
    setPlans({ status: "loading" });
    loadPlans();
  };

  const packages = plans.status === "ready" ? plans.packages : [];
  // Yearly first if there is one (usually the better deal), then monthly
  const yearly = packages.find((p) => billingPeriod(p)?.unit === "YEAR");
  const chosen = packages.find((p) => p.identifier === chosenId) ?? yearly ?? packages[0];
  const trial = chosen && freeTrial(chosen);

  const buy = async () => {
    if (!chosen) return;
    setBusy("buying");
    setProblem(undefined);
    try {
      const { customerInfo } = await Purchases.purchasePackage(chosen);
      success();
      apply(customerInfo);
    } catch (e) {
      if (isPurchasesError(e) && e.userCancelled) return;
      if (isPurchasesError(e) && e.code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) {
        setProblem("Your payment is waiting for approval. melfi will open as soon as it's confirmed.");
      } else {
        setProblem("That didn't go through. Please try again.");
      }
    } finally {
      setBusy(undefined);
    }
  };

  const restorePurchases = async () => {
    setBusy("restoring");
    setProblem(undefined);
    try {
      if (!(await restore())) setProblem("We couldn't find a melfi subscription on this account to restore.");
    } catch {
      setProblem("We couldn't restore purchases just now. Please try again.");
    } finally {
      setBusy(undefined);
    }
  };

  const centred = (content: ReactNode) => (
    <View className="flex-1 justify-center bg-paper px-xl" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {content}
    </View>
  );

  // Can't tell yet whether they're subscribed, or can't load the plans
  if (status === "failed" || plans.status === "failed") {
    return centred(
      <View>
        <View className="rounded-card border border-ink-line bg-white p-lg">
          <View className="flex-row items-start gap-md">
            <CloudOff color={colors.ink} size={20} strokeWidth={2} />
            <Text className="flex-1 font-body text-body text-ink">
              We couldn&apos;t load melfi&apos;s plans just now. Check your connection and try again.
            </Text>
          </View>
          <View className="ml-xxxl mt-md">
            <Button label="Try again" variant="quiet" onPress={status === "failed" ? check : retry} />
          </View>
        </View>
        <View className="mt-xl flex-row flex-wrap justify-center gap-x-xl">
          <TextLink label="Sign out" onPress={() => signOut()} />
          {skipForTesting && <TextLink label="Skip for testing" onPress={skipForTesting} />}
        </View>
      </View>,
    );
  }

  if (status !== "inactive" || plans.status === "loading") {
    return centred(
      <View accessibilityLiveRegion="polite" className="items-center gap-md">
        <ActivityIndicator color={colors.ink} />
        <Text className="font-body text-body text-ink-muted">Getting your plans…</Text>
      </View>,
    );
  }

  const legal = chosen
    ? `${trial ? `Free for ${trialLength(trial)}, then ${priceWords(chosen)}.` : `${priceWords(chosen)}.`} ` +
      `It renews automatically until you cancel. You can cancel any time in your ${storeName} settings.`
    : "";

  return (
    <View className="flex-1 bg-paper">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.xxl, paddingHorizontal: space.xl, paddingBottom: space.xl }}>
        <BrandHeart size={48} />
        <Text accessibilityRole="header" className="mt-xl font-display text-title text-ink">
          Your calm <Emphasis>diary</Emphasis> awaits.
        </Text>
        <Text className="mt-md font-body text-body text-ink-soft">
          Choose a plan to set up and keep your hours, clients and sessions together in one calm place.
        </Text>

        <View className="mt-xl gap-md">
          {BENEFITS.map((benefit) => (
            <View key={benefit} className="flex-row items-start gap-md">
              <View collapsable={false} className="mt-0.5 h-6 w-6 items-center justify-center rounded-pill bg-yellow">
                <Check color={colors.ink} size={14} strokeWidth={3} />
              </View>
              <Text className="flex-1 font-body text-body text-ink">{benefit}</Text>
            </View>
          ))}
        </View>

        {packages.length > 1 && (
          <View accessibilityRole="radiogroup" className="mt-xxl gap-md">
            {packages.map((pkg) => (
              <PlanOption
                key={pkg.identifier}
                pkg={pkg}
                selected={pkg.identifier === chosen?.identifier}
                bestValue={pkg === yearly}
                onPress={() => setChosenId(pkg.identifier)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* The decision, always in reach: one yellow button and the terms it comes with */}
      <View
        className="border-t border-ink-line bg-paper px-xl pt-lg"
        style={[shadows.card, { paddingBottom: insets.bottom + space.sm }]}
      >
        {problem && (
          <Text accessibilityLiveRegion="polite" className="mb-md text-center font-body-bold text-caption text-ink">
            {problem}
          </Text>
        )}
        <Button
          label={
            busy === "buying"
              ? "One moment…"
              : trial
                ? `Start your ${trialWords(trial)}`
                : chosen
                  ? `Subscribe for ${priceWords(chosen)}`
                  : "Subscribe"
          }
          fullWidth
          disabled={!chosen || !!busy}
          onPress={buy}
        />
        <Text className="mt-md text-center font-body text-caption text-ink-muted">{legal}</Text>

        <View className="mt-sm flex-row flex-wrap items-center justify-center gap-x-xl">
          <TextLink label="Terms" onPress={() => Linking.openURL(TERMS_URL)} />
          <TextLink label="Privacy" onPress={() => Linking.openURL(PRIVACY_URL)} />
          <TextLink label={busy === "restoring" ? "Restoring…" : "Restore purchases"} onPress={restorePurchases} />
        </View>

        {/* For someone who subscribed elsewhere (e.g. the website): no link to buy outside the app, which the
            App Store doesn't allow in the UK; just how to get their subscription recognised here */}
        <Text className="mt-sm text-center font-body text-caption text-ink-muted">
          Already subscribed? Use the account you subscribed with.
        </Text>
        <View className="flex-row flex-wrap items-center justify-center gap-x-xl">
          <TextLink label="Check again" onPress={check} />
          <TextLink label="Sign out" onPress={() => signOut()} />
          {skipForTesting && <TextLink label="Skip for testing" onPress={skipForTesting} />}
        </View>
      </View>
    </View>
  );
}
