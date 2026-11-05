# melfi app: manual test plan

Every workflow in the app, as steps and the result you should see. Work through a section, tick each row,
and note anything odd next to it. The automated flows in `.maestro/` cover the main journeys (marked
**[auto]**); the rest need a person.

## Before you start

- **Build:** the latest preview APK (or `npm run go` in Expo Go for quick checks; RevenueCat is off there).
- **Backend:** the Railway API is up. A quick check: `https://melfi-production-ff58.up.railway.app/api/v1/me`
  should answer `401` in a browser (it needs sign-in), not fail to load.
- **Test accounts:** use Clerk test emails so no real email is needed. Any address with `+clerk_test`, e.g.
  `luke+clerk_test1@example.com`, accepts the code **`424242`** (development instance only).
- **Sample data only.** Never real client names or contact details.
- **Today's date matters** for booking: the default hours are weekdays 09:00–12:00 and 13:00–17:00, so test
  bookings on a weekday at least a day ahead.

Result key: ✅ as expected · ❌ wrong (note what happened) · ➖ not applicable.

---

## A. Signing up and signing in

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| A1 **[auto]** | Fresh install. Open melfi. | Welcome screen: logo, "Your diary, your way.", **Continue**. | |
| A2 **[auto]** | Continue → enter a new `+clerk_test` email → **Continue with email**. | "Check your email." screen showing the email. | |
| A3 | Enter a wrong code, e.g. 111111 → Continue. | Calm error: "That code didn't work…". Stays on the screen. | |
| A4 | Wait 30 seconds → **Send a new code**. | Timer resets; no error. | |
| A5 **[auto]** | Enter `424242` → Continue. | "What's your name?" with First and Last name. | |
| A6 **[auto]** | Fill both names → Continue. | Account created; walkthrough continues (or the paywall, see B). | |
| A7 | On the code screen, **Use a different email**. | Back to the email screen. | |
| A8 | Continue with **Google** (new Google account). | Browser opens, returns to melfi, walkthrough starts. If Google didn't share a name, "What's your name?" appears with what it did share. | |
| A9 | Continue with **Microsoft**. | As A8. | |
| A10 | Close the Google browser without signing in. | Back on the sign-in screen, no error. | |
| A11 **[auto]** | Sign out (Settings), then sign in with the same email and `424242`. | Goes straight to Today: no walkthrough, no name step. | |
| A12 | Try 6+ wrong codes quickly. | "Too many tries for now…" message, no crash. | |
| A13 | There's no Apple button. | Only Google, Microsoft and email. | |

## B. Paid access (only once the server's paywall switch is on)

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| B1 | Sign up a new account. | Paywall straight after sign-in, before the walkthrough: "Your calm diary awaits." with plans from Google Play. | |
| B2 | Pick a plan → start the trial (licence tester account). | Play's sheet; after paying, the walkthrough starts within a few seconds. | |
| B3 | Settings → Subscription. | "N days left in your free trial · Through Google Play". | |
| B4 | **Restore purchases** on a second phone signed into the same Play account. | Access comes back. | |
| B5 | Let a test subscription lapse, then try to change anything (e.g. add a client). | The paywall takes over; message "You'll need a subscription or free trial to make changes." | |
| B6 | While lapsed, delete a client. | Works (deleting is always allowed). | |
| B7 | Until the switch is on. | No paywall at all; everyone goes straight in. | |

## C. The walkthrough (onboarding)

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| C1 **[auto]** | "How should clients see you?" | Display name is already filled with your first and last name. The booking-page preview updates as you type. | |
| C2 | Clear it to one letter. | Continue is disabled (needs 2+ characters). | |
| C3 | **Use a different account**. | Signed out, back to Welcome. | |
| C4 **[auto]** | Places: turn on **In person**, fill name and address; turn on **Video call**, name it. Continue. | Saves (button shows "Saving…"), moves on. | |
| C5 | Places: turn on In person but leave the address empty. | Continue stays disabled. | |
| C6 **[auto]** | Hours: pick a preset → Continue. | Moves on. | |
| C7 **[auto]** | Capacity: change the daily limit and buffer → Continue. | Moves on; later Schedule shows the same values. | |
| C8 **[auto]** | After capacity. | Straight to the "Done" screen: no calendar step while calendar sync is switched off (`CALENDAR_SYNC_ENABLED`). The progress bar has 4 steps. | |
| C9 **[auto]** | Done: leave **Show weekly insights** on → **Open my diary**. | Today opens. | |
| C10 | Kill the app halfway through the walkthrough and reopen. | Picks up at the name step, not the welcome screen. | |

## D. Today

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| D1 **[auto]** | Open Today. | Header "TODAY" and the date; week strip; your hours for the day; the day's sessions or a calm empty message. | |
| D2 | Tap another day in the week strip. | Header and sessions change; content slides in from that side. "Back to today" appears. | |
| D3 | Swipe the week strip left and right. | Moves a week at a time. | |
| D4 | **Back to today**. | Returns to today. | |
| D5 **[auto]** | **Go to a date** (calendar icon) → swipe the month left/right, and use ‹ ›. | Months turn with a slide; tapping a date opens that day on Today. | |
| D6 | Week strip bars on a day with sessions. | Bars fill towards the daily limit; a small yellow mark if over. | |
| D7 | Insights card (a week with sessions, insights on). | Dark card with a gentle message and one action. Off when insights are switched off in Settings. | |
| D8 | New account: Getting started card. | "Add your first client" then "Book a session or send a booking link"; ticks off as you do them; can be dismissed. | |
| D9 | Empty this week, sessions later. | Next session card points to the next one; tapping it opens that day. | |
| D10 | Tap the hours line → **Change**. | Opens that date's one-off hours sheet. | |
| D11 | Pull down to refresh. | Spinner, then fresh data; no duplicates. | |
| D12 | Tap a session in the list. | Session sheet opens (see G). | |
| D13 | Buffers between sessions. | Striped blocks between sessions. | |

## E. Clients

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| E1 **[auto]** | Clients tab → **Add a client** → first, last, email (phone optional) → **Add client**. | Back on the list; the client is there. | |
| E2 | Add with a badly formed email. | A calm error; nothing saved. | |
| E3 | Search by part of a name. | List filters as you type. | |
| E4 **[auto]** | Open a client. | Contact details, next session, buttons: Book a session, Send booking link, Edit details, Remove client. | |
| E5 | Edit details → change the phone → Save changes. | Updated on the client page and list. | |
| E6 | Tap the email / phone. | Opens the mail app / dialler. | |
| E7 | **Remove client** → Keep. | Nothing happens. | |
| E8 | **Remove client** → Remove. | Client and all their sessions are gone (also from Today). | |
| E9 | Kill and reopen the app. | Clients load again from the server (they're never saved on the phone). | |

## F. Booking a session

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| F1 **[auto]** | **+** (New session) → **Book a session** → choose a client. | Book screen: client, day, session type, place, free times. | |
| F2 | Change the day. | "Finding your free times…", then that day's times from the server. | |
| F3 | Choose a different session type. | Times change to fit its length. | |
| F4 | A day off. | No times; a calm note. | |
| F5 **[auto]** | Pick a time → **Book Mon 10:00** (etc). | Toast "Booked … with Alex"; the session shows on Today. | |
| F6 | Book on a day already at the daily limit. | Gentle capacity note; times still offered from the phone's own calculation. | |
| F7 | Two phones book the same time at once. | The second gets "That time overlaps another session" style message; nothing double-booked. | |
| F8 | No places set up. | Button reads "Add a place first". | |
| F9 | From a client page → Book a session. | Client already chosen. | |
| F10 | From Free times (Schedule) → tap a time. | Book screen opens on that date and time. | |

## G. A booked session

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| G1 **[auto]** | Open a future session. | Who, when, where, type; Move and Cancel session. | |
| G2 **[auto]** | **Move** → pick a new time → **Move to …**. | Toast "Moved to …"; Today shows the new time. | |
| G3 **[auto]** | **Cancel session** → Keep it. | Nothing changes. | |
| G4 **[auto]** | **Cancel session** → Cancel session. | It leaves the diary; toast with Undo. | |
| G5 | Undo straight after cancelling. | It's back. | |
| G6 | A session that has finished. | **Mark as attended** / **Did not attend**; "Did not attend" shows on the timeline. | |

## H. Booking links

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| H1 **[auto]** | **+** → **Send a booking link** → choose a client. | Session to offer, places, days; "Alex will see N free times across N days…". | |
| H2 | Change places / days / session type. | The count updates (and never includes times sooner than your minimum notice). | |
| H3 **[auto]** | **Share link with Alex**. | Android share sheet with "… has shared some times for you to book a session: https://melfi.care/b/…". No client details in the message. | |
| H4 | Share via WhatsApp/Messages, then cancel the share. | The screen stays open if cancelled; closes once shared. | |
| H5 | Open the link on another phone. | The melfi.care booking page *(once the website page is built)*: no client name shown. | |
| H6 | Client books through the link. | You get the "New booking" email; the session appears in your diary after refresh. | |
| H7 | Turn off a place used in a link, or the server is down. | A calm error under the button; nothing shared. | |

## I. Schedule: Hours

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| I1 **[auto]** | Schedule tab → **Daily limit** tile → + / − → Done. | Tile shows the new limit; Today's bars use it. | |
| I2 **[auto]** | **Buffer** tile → choose 20 minutes → Done. | Tile shows 20 min. | |
| I3 | Tap a weekday → edit hours (From/To wheel) → Save. | Day shows the new hours. | |
| I4 | Add a second block of hours; remove one. | Saved; shown as "09:00–12:00 · 13:00–17:00" style. | |
| I5 | **Use these hours every weekday**. | All weekdays match. | |
| I6 | Turn a day off. | "Day off". | |
| I7 **[auto]** | **Change a specific day** → swipe to next month → pick a date → turn off **Working this day** → Done. | That date shows **Changed**; Today shows a day off there. | |
| I8 | Open a changed date → **Go back to usual hours**. | Changed badge gone. | |
| I9 **[auto]** | **See your free times**. | Next two weeks of free times; tap one → Book opens at that time. | |
| I10 | Calendars while sync is switched off. | No "Connect Google or Outlook" card, no "Other calendars" row, no Calendars row in Settings, no busy times on Today. | |
| I11 | Kill the app straight after changing hours, reopen. | The change stuck (saved to the server). | |

## J. Schedule: Booking

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| J1 | Booking → session types → add "Assessment", 90 min. | Listed with its length. No price field anywhere. | |
| J2 | Edit a type's name and length. | Updated. | |
| J3 | **Make this your usual session**. | Moves to the top, marked "Your usual session". | |
| J4 | Remove a session type (not the only one). | Gone; past sessions keep it. | |
| J5 | **Add a place** (in person, with address). | Listed. | |
| J6 | Remove a place used in your hours. | Refused kindly ("used in your schedule…"). | |
| J7 **[auto]** | **Minimum notice** → choose 48 hours → Done. | Row shows "At least 48 hours ahead"; booking link counts drop accordingly. | |
| J8 **[auto]** | **Cancellation notice** → choose 48 hours → Done. | Row shows "Up to 48 hours before". | |
| J9 | Under Notice. | A note: clients get a reminder email at 9am the day before each session. | |
| J10 | Book a session for tomorrow before 9am today (client with your own `+test` email). | Reminder email arrives at 9am tomorrow, with date, time, place and session; replying goes to you. | |
| J11 | Book one for tomorrow *after* 9am today. | No reminder (they've only just arranged it). | |
| J12 | Move a session after its reminder has gone. | A new reminder for the new time. | |
| J13 | Cancel a session before its reminder. | No reminder. | |

## K. Notifications

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| K1 **[auto]** | Bell (top right of Today) with nothing to report. | "You're all caught up." | |
| K2 | Book a day above your daily limit (within two weeks). | Yellow dot on the bell; card "… is busier than usual"; **See the day** opens it on Today. | |
| K3 | Open notifications, go back. | Dot gone; reopening shows the card without its dot. | |
| K4 | Payment problem / trial ending (store test accounts). | Matching card with a button to manage the subscription. | |

## L. Settings

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| L1 | Profile → change display name. | Saved; shown on the booking-link message. | |
| L2 | Turn **Show insights** off and on. | Today's insight card hides and returns. | |
| L3 | **Subscription**. | Opens Google Play's management (or the website's billing page). | |
| L4 | **Terms of use** / **Privacy policy**. | Open melfi.care pages *(once published)*. | |
| L5 **[auto]** | **Sign out**. | Welcome screen; signing in again shows your data. | |
| L6 **[auto]** | **Delete account** → read the warning → Delete account. | Signed out to Welcome. Signing up again with the same email starts fresh (no old clients). | |
| L7 | Delete account with no connection. | "Your account wasn't deleted…" and nothing is lost. | |

## M. When things go wrong

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| M1 | Aeroplane mode, open the app. | Calm "couldn't reach melfi" messages with **Try again**; no crash, no made-up hours. | |
| M2 | Back online → Try again. | Everything loads. | |
| M3 | Aeroplane mode while booking. | Calm error; nothing booked twice once back online. | |
| M4 | Change hours while offline, go back online. | The change is sent when the connection returns (or a clear message if not). | |
| M5 | Sign in to the same account on a second phone. | Same clients, sessions, hours and settings. | |
| M6 | Leave the app in the background for an hour, reopen. | Still signed in; data refreshes. | |

## N. Accessibility

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| N1 | Largest font size (Android Settings → Display). | Everything readable; nothing cut off on Today, Book, Schedule, Settings. | |
| N2 | Remove animations (Settings → Accessibility). | No slides; content just appears. | |
| N3 | TalkBack on: sign in, book a session, open notifications. | Every button is read with a clear name ("New session", "Go to a date", "Notifications, 1 new"…). | |
| N4 | Month calendar with TalkBack. | Arrows read "Previous month" / "Next month"; days read in full. | |

## O. Privacy promises

| ID | Steps | Expected | ✓ |
| --- | --- | --- | --- |
| O1 | Share a booking link. | Message holds only your name and the link: no client name. | |
| O2 | Insights. | Mention only totals (sessions, days), never a client. | |
| O3 | Notifications. | No client names. | |
| O4 | After signing out, check nothing about clients remains (reinstall not needed). | Signing in as someone else shows none of the previous clients. | |

---

**Found something?** Note the ID, what you did and what you saw, and a screenshot if you can.
