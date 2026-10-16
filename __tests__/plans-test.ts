import type { PurchasesPackage } from "react-native-purchases";

import { freeTrial, perMonthWords, planName, priceWords, trialLength, trialWords } from "@/lib/plans";

/** Just the parts of a RevenueCat package the paywall reads */
const pkg = (product: Record<string, unknown>) =>
  ({
    identifier: "p",
    product: {
      priceString: "£9.99",
      subscriptionPeriod: "P1M",
      title: "melfi",
      introPrice: null,
      defaultOption: null,
      pricePerMonthString: null,
      ...product,
    },
  }) as unknown as PurchasesPackage;

describe("plan wording", () => {
  it("words monthly, yearly and other prices", () => {
    expect(priceWords(pkg({}))).toBe("£9.99 a month");
    expect(planName(pkg({}))).toBe("Monthly");

    const yearly = pkg({ priceString: "£89.99", subscriptionPeriod: "P1Y", pricePerMonthString: "£7.50" });
    expect(priceWords(yearly)).toBe("£89.99 a year");
    expect(planName(yearly)).toBe("Yearly");
    expect(perMonthWords(yearly)).toBe("£7.50 a month, billed yearly");

    expect(priceWords(pkg({ priceString: "£24.99", subscriptionPeriod: "P3M" }))).toBe("£24.99 every 3 months");
  });

  it("reads a free trial from the App Store's introductory price", () => {
    const trial = freeTrial(pkg({ introPrice: { price: 0, periodUnit: "DAY", periodNumberOfUnits: 14, cycles: 1 } }));
    expect(trial && trialWords(trial)).toBe("14-day free trial");
    expect(trial && trialLength(trial)).toBe("14 days");
  });

  it("reads a free trial from Google Play's free phase", () => {
    const trial = freeTrial(pkg({ defaultOption: { freePhase: { billingPeriod: { unit: "MONTH", value: 1 } } } }));
    expect(trial && trialWords(trial)).toBe("1-month free trial");
  });

  it("doesn't call a paid introductory price a free trial", () => {
    const paidIntro = { price: 4.99, periodUnit: "MONTH", periodNumberOfUnits: 1, cycles: 1 };
    expect(freeTrial(pkg({ introPrice: paidIntro }))).toBeUndefined();
    expect(freeTrial(pkg({}))).toBeUndefined();
  });
});
