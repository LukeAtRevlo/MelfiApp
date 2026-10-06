// Words for RevenueCat plans on melfi's own paywall: "£9.99 a month", "14-day free trial".
// Prices and trials always come from RevenueCat (already in the customer's currency), never hard-coded.

import { Platform } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

type Unit = "DAY" | "WEEK" | "MONTH" | "YEAR";
type Span = { unit: Unit; value: number };

const UNIT_WORDS: Record<Unit, [one: string, many: string]> = {
  DAY: ["day", "days"],
  WEEK: ["week", "weeks"],
  MONTH: ["month", "months"],
  YEAR: ["year", "years"],
};

const isUnit = (unit: string): unit is Unit => unit in UNIT_WORDS;

/** "P1M" → 1 month, "P1Y" → 1 year, "P2W" → 2 weeks */
function parseIsoPeriod(iso: string | null): Span | undefined {
  const match = iso?.match(/^P(\d+)([DWMY])$/);
  if (!match) return undefined;
  const unit = ({ D: "DAY", W: "WEEK", M: "MONTH", Y: "YEAR" } as const)[match[2] as "D" | "W" | "M" | "Y"];
  return { unit, value: Number(match[1]) };
}

/** How often it bills */
export function billingPeriod(pkg: PurchasesPackage): Span | undefined {
  return parseIsoPeriod(pkg.product.subscriptionPeriod);
}

/** "month", "year", "3 months" */
const spanWords = ({ unit, value }: Span) => (value === 1 ? UNIT_WORDS[unit][0] : `${value} ${UNIT_WORDS[unit][1]}`);

/** "£9.99 a month", "£89.99 a year", "£24.99 every 3 months" */
export function priceWords(pkg: PurchasesPackage) {
  const period = billingPeriod(pkg);
  if (!period) return pkg.product.priceString;
  return period.value === 1 ? `${pkg.product.priceString} a ${spanWords(period)}` : `${pkg.product.priceString} every ${spanWords(period)}`;
}

/** "Monthly", "Yearly", or the store's own title */
export function planName(pkg: PurchasesPackage) {
  const period = billingPeriod(pkg);
  if (period?.value === 1 && period.unit === "MONTH") return "Monthly";
  if (period?.value === 1 && period.unit === "YEAR") return "Yearly";
  return pkg.product.title;
}

/** For yearly plans: "£7.50 a month, billed yearly" */
export function perMonthWords(pkg: PurchasesPackage) {
  const period = billingPeriod(pkg);
  if (period?.unit !== "YEAR" || !pkg.product.pricePerMonthString) return undefined;
  return `${pkg.product.pricePerMonthString} a month, billed yearly`;
}

/**
 * The free trial, if the plan has one: iPhone reports it as a free introductory price, Android as a free
 * phase. Whether this person can still have it is decided by the store when they buy.
 */
export function freeTrial(pkg: PurchasesPackage): Span | undefined {
  const intro = pkg.product.introPrice;
  if (intro && intro.price === 0 && isUnit(intro.periodUnit)) {
    return { unit: intro.periodUnit, value: intro.periodNumberOfUnits * Math.max(1, intro.cycles) };
  }
  const phase = pkg.product.defaultOption?.freePhase?.billingPeriod;
  if (phase && isUnit(phase.unit)) return { unit: phase.unit, value: phase.value };
  return undefined;
}

/** "14-day free trial", "1-month free trial" */
export const trialWords = (trial: Span) => `${trial.value}-${UNIT_WORDS[trial.unit][0]} free trial`;

/** "14 days", "1 month" */
export const trialLength = (trial: Span) => (trial.value === 1 ? `1 ${UNIT_WORDS[trial.unit][0]}` : `${trial.value} ${UNIT_WORDS[trial.unit][1]}`);

/** Where they'd cancel a subscription bought in the app */
export const storeName = Platform.OS === "ios" ? "App Store" : "Google Play";
