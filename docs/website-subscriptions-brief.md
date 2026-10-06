# Brief: subscriptions on the melfi website

You're building the subscription (checkout and billing) part of the melfi website. melfi also has an iPhone and
Android app. People can subscribe **either in the app** (Apple / Google in-app purchase) **or on the website**, and
either way they get the same access everywhere. This brief explains how that has to work so the two stay in step.
Please follow it closely: the app is already built against these rules.

## What melfi is

melfi is a calm diary app for therapists: working hours, daily capacity, buffers between sessions, booking links for
clients and gentle weekly insights. There is **one subscription**, "melfi individual". The product name is always
lowercase: **melfi**.

## The three rules everything depends on

1. **One account system: Clerk.** The website must use **the same Clerk application** as the app (same Clerk instance
   and publishable key), so a person who signs in on the website is the same user as in the app. Offer the same
   sign-in methods: email with a 6-digit code (no passwords), Apple, Google and Microsoft.
2. **One identity for billing: the melfi id.** RevenueCat's "app user ID" must be **exactly the melfi id**: the `id`
   returned by the backend's `GET /api/v1/me` (a UUID such as `6f1c2e8a-…`), called with the signed-in user's Clerk
   token. The app and the backend's RevenueCat webhooks both use it. Never use the Clerk user id, the email address
   or an anonymous RevenueCat id instead. If the ids differ, someone who pays on the website won't be recognised in
   the app or by the backend.
3. **One source of truth for access: RevenueCat, via the melfi backend.** Access is the RevenueCat entitlement
   **`melfi_individual`**, which the backend reports as `hasAccess` from `GET /api/v1/billing/subscription`. Never
   decide access yourself (no "paid" flag in the website's database, no checking Stripe directly).

## How to take payment: RevenueCat Web Billing

Use **RevenueCat Web Billing** with RevenueCat's web SDK, **`@revenuecat/purchases-js`**. It runs payment through a
Stripe account connected in the RevenueCat dashboard, and records the purchase in RevenueCat against the user, so the
app sees it straight away.

- **Sign-in comes first.** Only show checkout to a signed-in user. No anonymous purchases.
- **Configure with the melfi id** (fetch `GET /api/v1/me` first, with `Authorization: Bearer <Clerk token>`):
  ```ts
  import { Purchases } from "@revenuecat/purchases-js";

  const me = await fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${await getToken()}` } })
    .then((r) => r.json());

  const purchases = Purchases.configure({
    apiKey: WEB_BILLING_PUBLIC_API_KEY, // the RevenueCat *Web Billing* public key, not the app keys
    appUserId: me.id,
  });
  ```
  The backend needs CORS allowing the website's origin for `/api/v1/me` and `/api/v1/billing/subscription`.
- **Plans and prices** come from RevenueCat, never hard-coded: `await purchases.getOfferings()`, then use
  `offerings.current` and its packages. Prices come back in the customer's currency.
- **Buy:** `await purchases.purchase({ rcPackage: pkg })`. You may instead use `purchases.presentPaywall()` if you
  design the paywall in RevenueCat, but a page in melfi's own style is preferred (see Design).
- **Check access:** the backend's `GET /api/v1/billing/subscription` (`hasAccess`) is the answer that counts. Right
  after a purchase it takes a few seconds to update (RevenueCat tells it by webhook), so poll it every 2 seconds for
  up to 30 seconds, or show RevenueCat's own answer meanwhile: `"melfi_individual" in (await
  purchases.getCustomerInfo()).entitlements.active`.

Check the current RevenueCat Web SDK docs (https://www.revenuecat.com/docs/web/web-billing/web-sdk) for exact
signatures before writing code; don't rely on memory.

## Pages and states to build

**Pricing / subscribe page** (signed in, not subscribed):
- The plan from `offerings.current`, with price, billing period and any free trial, as RevenueCat returns them.
- Clear wording: it renews automatically until cancelled, and they can cancel any time.
- Links to the Terms and the Privacy Policy.
- One primary button, e.g. "Start your free trial" or "Subscribe".

**Already subscribed** (before showing any checkout, always check the entitlement, so nobody pays twice):
- Use `GET /api/v1/billing/subscription`: `store`, `expiresAt`, `willRenew`, `isTrial`, `billingIssue`, `managementUrl`.
- Bought on the website (`store: "rc_billing"`): show their plan and a **Manage subscription** link to `managementUrl`.
- Bought in the app (`app_store` / `play_store`): say so kindly and send them to manage it there ("Manage it in your
  iPhone's Settings" / "in Google Play"). Don't sell them a second subscription.
- `billingIssue: true`: gently ask them to update their payment details (via `managementUrl`).
- `willRenew: false`: "Your subscription ends on 4 November." 

**After a successful purchase:**
- "You're all set." Then: open melfi on your phone and sign in with the **same account**. Include the App Store and
  Google Play links.
- The app picks the subscription up automatically when they sign in. Someone already looking at the app's paywall
  can tap "Check again".

**Account / billing page:** plan, renewal or end date, and **Manage subscription** (to `managementURL` for web
subscriptions). Cancelling, changing card and invoices all happen there.

## Things the website must not do

- Never put the RevenueCat **secret** key, the Stripe secret key or the Clerk secret key in browser code. Only the
  public keys belong in the browser.
- Don't store card details yourself (Stripe handles them).
- Don't create your own "is subscribed" logic or database flag; ask the melfi backend
  (`GET /api/v1/billing/subscription`), which RevenueCat keeps up to date by webhook.
- Don't create a second account system or let people check out without signing in.

## Pricing and the App Store

- The website may promote subscribing on the web, and may price differently from the app.
- The app deliberately doesn't mention or link to website purchases (App Store rules in the UK). Don't build anything
  that depends on the app sending people to the website to pay.

## Privacy

melfi handles therapists' client information, so trust matters. Billing pages handle only the therapist's own account
and payment; they never touch client data. Keep analytics on billing pages minimal, and mention in the Privacy Policy
that payments are processed by Stripe through RevenueCat.

## Design and voice (match the app)

- **Voice:** British English, sentence case everywhere (including buttons), calm and kind. Suggest, never pressure: no
  countdowns, fake scarcity or guilt. Buttons say what happens ("Start your free trial", not "OK").
- **Colours:** ink `#1c1906` (text, dark surfaces), paper `#fefefa` (background), white `#ffffff` (cards), yellow
  `#ffe100` (the one primary action per page; pressed `#ffed6a`). Hairlines and muted text use ink at 10% and 60%
  opacity.
- **Type:** Lora Medium for headings, Lexend for body (Lexend Bold for labels and buttons).
- **Shapes:** pill-shaped buttons; cards with generous rounded corners (about 24px).

## Set-up someone needs to do (not code)

1. RevenueCat: create a **Web Billing** app in the same project as the iOS and Android apps, connect Stripe, create the
   web product(s), attach them to the **`melfi_individual`** entitlement, and add them to the **current offering**.
2. Clerk: add the website's domain to the **same** Clerk application the app uses.
3. Legal: Terms and Privacy Policy pages, including auto-renewal and cancellation wording.

## Test before launch

- Sign up on the website, subscribe in Stripe test mode, then sign in to the app with the same account: the app goes
  straight to the diary, not the paywall.
- Subscribe in the app first, then visit the website: it shows "subscribed through the App Store / Google Play" and
  offers no second purchase.
- Signed out: no checkout is reachable.
- Cancel through Manage subscription: access continues until the end of the period, then the app shows the paywall.
- Signing in with a different account doesn't show the first person's subscription.
