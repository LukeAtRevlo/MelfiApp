#!/usr/bin/env node
// Fills a TEST account with realistic made-up data: places, session types, clients, a month of past
// sessions (for Insights), two weeks of upcoming ones and a booking link.
//
//   node scripts/seed-test-user.mjs <email> [api-url]
//   (or in VS Code: Terminal → Run Task → "melfi: seed test user")
//
// It signs in as that user through Clerk's Backend API (a short-lived session made with the
// DEVELOPMENT secret key), then uses melfi's own API, exactly like the app: names are encrypted by the
// backend and every rule applies. Safety rails:
//   - only a development key (sk_test_...) is accepted, never a live one, so real therapists can't be touched
//   - it stops if the account already has clients, so running it twice doesn't double everything
//   - clients are made up: phones from Ofcom's drama range (07700 900xxx), emails at Resend's test inbox
//     (delivered+...@resend.dev), so reminders and confirmations never reach a real person
//
// The key comes from CLERK_SECRET_KEY, or else the file ~/.melfi/clerk-secret-key. Never put it in git.

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";

const PRODUCTION_API = "https://melfi-production-ff58.up.railway.app";
const CLERK_API = "https://api.clerk.com/v1";
const ZONE = "Europe/London";

// --busy: a full diary for testing everything (more clients, fuller days, today, six weeks each way)
const busy = process.argv.includes("--busy");
const [email, apiArg] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const apiBase = `${(apiArg || PRODUCTION_API).replace(/\/+$/, "").replace(/\/api\/v1$/, "")}/api/v1`;

function stop(message) {
  console.error(`\n✋ ${message}`);
  process.exit(1);
}

if (!email || !email.includes("@")) stop("Give the test account's email: node scripts/seed-test-user.mjs you@example.com");

function clerkSecret() {
  const fromEnv = process.env.CLERK_SECRET_KEY?.trim();
  if (fromEnv) return fromEnv;
  try {
    return readFileSync(join(homedir(), ".melfi", "clerk-secret-key"), "utf8").trim();
  } catch {
    return stop("No Clerk key. Set CLERK_SECRET_KEY, or save the development secret key in ~/.melfi/clerk-secret-key.");
  }
}
const secret = clerkSecret();
if (!secret.startsWith("sk_test_")) stop("That isn't a development Clerk key (sk_test_...). Live keys are refused, so real accounts are never touched.");

// ---- Clerk: sign in as the test user ----

async function clerk(method, path, body) {
  const res = await fetch(`${CLERK_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) stop(`Clerk said ${res.status} for ${method} ${path}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

let sessionId;
let token = { jwt: "", at: 0 };
/** A fresh session token; Clerk's last about a minute, so a new one is fetched every 45 seconds */
async function bearer() {
  if (Date.now() - token.at > 45_000) {
    const { jwt } = await clerk("POST", `/sessions/${sessionId}/tokens`);
    token = { jwt, at: Date.now() };
  }
  return token.jwt;
}

// ---- melfi API ----

async function api(method, path, body, { allow = [] } = {}) {
  const res = await fetch(`${apiBase}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await bearer()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (allow.includes(res.status)) return { status: res.status };
  if (res.status === 402) stop("The backend wants a subscription (402). Add this email to BILLING_TEST_ACCESS_EMAILS, or start a trial in the app first.");
  if (!res.ok) stop(`melfi said ${res.status} for ${method} ${path}: ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? {} : res.json();
}

// ---- Dates in the therapist's time zone (London), as the API expects ----

/** "2026-12-03T10:00:00+00:00" for a London wall-clock time on a given day */
function londonTime(day, hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const guess = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m));
  const offsetName = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, timeZoneName: "longOffset" })
    .formatToParts(guess)
    .find((p) => p.type === "timeZoneName").value; // "GMT" or "GMT+01:00"
  const offset = offsetName === "GMT" ? "+00:00" : offsetName.slice(3);
  const pad = (n) => String(n).padStart(2, "0");
  return `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}T${pad(h)}:${pad(m)}:00${offset}`;
}

/** Today in London, as a UTC-midnight date for easy day arithmetic */
function londonToday() {
  const [y, mo, d] = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date()).split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d));
}
const addDays = (day, n) => new Date(day.getTime() + n * 86_400_000);
const isWeekday = (day) => day.getUTCDay() >= 1 && day.getUTCDay() <= 5;

// ---- The made-up data ----

const CLIENTS = [
  ["Robin", "Baker", "07700 900101"],
  ["Sam", "Patel", "07700 900102"],
  ["Alex", "Morgan", null],
  ["Jordan", "Lee", "07700 900104"],
  ["Priya", "Shah", "07700 900105"],
  ["Tom", "Okafor", null],
  ["Ellie", "Wright", "07700 900107"],
  ["Chris", "Doyle", "07700 900108"],
  ...(busy
    ? [
        ["Maya", "Hughes", "07700 900109"],
        ["Ben", "Carter", null],
        ["Hannah", "Price", "07700 900111"],
        ["Leo", "Turner", "07700 900112"],
        ["Grace", "Evans", null],
        ["Omar", "Hussain", "07700 900114"],
        ["Zoe", "Clarke", "07700 900115"],
        ["Dan", "Walsh", "07700 900116"],
      ]
    : []),
];
const testEmail = (first, last) => `delivered+${first}.${last}@resend.dev`.toLowerCase();

/** Session times on a working day, and which are online. Different each weekday so the diary looks real */
const DAY_PLANS = {
  1: [["10:00", "room"], ["11:00", "room"], ["14:00", "online"]],
  2: [["09:30", "online"], ["13:00", "room"]],
  3: [["10:00", "room"], ["11:00", "room"], ["15:00", "online"], ["16:00", "online"]],
  4: [["09:30", "room"], ["14:00", "room"]],
  5: [["10:00", "online"]],
};

/** --busy: fuller days. Wednesday goes over a daily limit of 6, Friday is light, one Saturday session */
const BUSY_DAY_PLANS = {
  1: [["09:00", "room"], ["10:00", "room"], ["11:00", "room"], ["13:30", "online"], ["14:30", "online"], ["15:30", "room"]],
  2: [["09:00", "online"], ["10:00", "online"], ["11:15", "room"], ["14:00", "room"], ["16:00", "online"]],
  3: [["09:00", "room"], ["10:00", "room"], ["11:00", "room"], ["13:00", "online"], ["14:00", "online"], ["15:00", "online"], ["16:00", "room"]],
  4: [["09:30", "room"], ["11:00", "room"], ["14:00", "room"], ["15:00", "online"]],
  5: [["10:00", "online"], ["11:00", "online"], ["13:00", "room"]],
  6: [["10:00", "online"]],
  0: [],
};

async function main() {
  console.log(`\nmelfi seed: ${email}\nBackend: ${apiBase}\n`);

  const users = await clerk("GET", `/users?email_address=${encodeURIComponent(email)}`);
  if (!Array.isArray(users) || users.length === 0) stop("No Clerk user with that email in the development instance. Sign up in the app first.");
  if (users.length > 1) stop("More than one Clerk user has that email; sort that out in the Clerk dashboard first.");
  const user = users[0];

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Add made-up clients and sessions to ${email}? Type yes to carry on: `);
  rl.close();
  if (answer.trim().toLowerCase() !== "yes") stop("Nothing changed.");

  ({ id: sessionId } = await clerk("POST", "/sessions", { user_id: user.id }));
  try {
    await seed();
  } finally {
    // Signs this script's session out again; the user's own sign-ins are untouched
    await clerk("POST", `/sessions/${sessionId}/revoke`).catch(() => {});
  }
}

async function seed() {
  await api("GET", "/me"); // makes the account on the backend if this is its first request

  const existing = await api("GET", "/clients");
  if (existing.length > 0) stop(`This account already has ${existing.length} client(s). Seed a fresh test account instead.`);

  console.log("Places…");
  const room = await api("POST", "/places", { type: "IN_PERSON", name: "Brighton studio", address: "4 Queen's Road, Brighton BN1 3XE" });
  const online = await api("POST", "/places", { type: "REMOTE", name: "Zoom" });

  console.log("Session types…");
  let types = await api("GET", "/session-types");
  if (types.length === 0) types = [await api("POST", "/session-types", { name: "Session", durationMinutes: 50 })];
  const usual = types[0];
  const consultation = await api("POST", "/session-types", { name: "First consultation", durationMinutes: 60 });

  // Working hours only if they haven't set any, so their own onboarding choices are kept
  const schedule = await api("GET", "/schedule", undefined, { allow: [404] });
  if (schedule.status === 404) {
    console.log("Working hours (none yet: weekdays 9 to 5 with lunch)…");
    const both = [room.id, online.id];
    const day = [{ startTime: "9:00", endTime: "12:30", locationIds: both }, { startTime: "13:00", endTime: "17:00", locationIds: both }];
    await api("PUT", "/schedule", {
      slots: { MONDAY: day, TUESDAY: day, WEDNESDAY: day, THURSDAY: day, FRIDAY: day, SATURDAY: [], SUNDAY: [] },
    });
  }

  console.log("Clients…");
  const clients = [];
  for (const [firstName, lastName, phone] of CLIENTS) {
    clients.push(await api("POST", "/clients", { firstName, lastName, email: testEmail(firstName, lastName), ...(phone && { phone }) }));
  }

  console.log(busy ? "Sessions (six weeks back, six weeks ahead, busy)…" : "Sessions (four weeks back, two weeks ahead)…");
  const today = londonToday();
  const [from, to] = busy ? [-42, 42] : [-28, 14];
  let n = 0;
  let made = 0;
  for (let offset = from; offset <= to; offset++) {
    const day = addDays(today, offset);
    let plan;
    if (busy) {
      // Full for the next three weeks, then thinning out, as diaries do
      plan = BUSY_DAY_PLANS[day.getUTCDay()].filter((_, i) => offset <= 21 || i % 2 === 0);
    } else {
      if (!isWeekday(day) || offset === 0) continue;
      // Upcoming weeks are a little lighter, as diaries usually are
      plan = DAY_PLANS[day.getUTCDay()].filter((_, i) => offset < 0 || i % 2 === 0 || offset <= 3);
    }
    for (const [time, where] of plan) {
      const client = clients[n % clients.length];
      // A client's first-ever session is a consultation
      const type = n < clients.length ? consultation : usual;
      const session = await api(
        "POST",
        "/sessions",
        { clientId: client.id, locationId: (where === "room" ? room : online).id, sessionTypeId: type.id, startDateTime: londonTime(day, time) },
        { allow: [409] },
      );
      n++;
      if (session.status === 409) continue; // something already there (their own test session): skip it
      made++;
      // A few past ones didn't happen; never emails anyone (no notifyClient)
      if (offset < 0 && n % 11 === 0) await api("PATCH", `/sessions/${session.id}`, { status: "CANCELLED" });
      else if (offset < 0 && n % 9 === 0) await api("PATCH", `/sessions/${session.id}`, { status: "NO_SHOW" });
    }
  }

  console.log("A booking link…");
  const link = await api("POST", "/booking-links", { clientId: clients[2].id, sessionTypeId: usual.id });

  console.log(`\n✅ Done: 2 places, ${clients.length} clients, ${made} sessions and a booking link.`);
  if (link.url) console.log(`   Booking link: ${link.url}`);
  console.log("   Pull down to refresh in the app (or reopen it) to see them.\n");
}

main().catch((error) => stop(error instanceof Error ? error.message : String(error)));
