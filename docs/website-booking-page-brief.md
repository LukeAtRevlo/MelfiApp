# Brief: the client booking page on melfi.care

You're building the page a therapist's **client** opens to book a session: `https://melfi.care/b/{token}`. A therapist
creates the link in the melfi app and sends it to one client (by message or email). The client doesn't have an account
and doesn't need the app: they open the link, confirm it's them with a code, pick a time, and that's it.

The backend does all the real work (codes, free times, booking, cancelling). **The page only shows screens and calls
the backend's public endpoints**, described in `backend-booking-links-spec.md` (Public booking flow). Please read that
section first and use its exact endpoints and responses; don't calculate availability or rules in the page.

## Who it's for

People in therapy. Many will open the link on a phone, some anxious or in a hurry. The page must feel safe, calm and
very simple: one decision per step, plain words, nothing pushy, nothing that exposes them.

## The flow, step by step

1. **Open the link** (`GET /public/b/{token}`):
   - `ACTIVE`: "**Sam Taylor Therapy** has shared some times with you." Then: "To keep this private, we'll send a code
     to the email Sam Taylor Therapy has for you." Button: **Send my code**.
   - `USED`: they've already booked: same code step, then show their booking (step 5).
   - `EXPIRED`: "This link has expired. Please ask Sam Taylor Therapy for a new one." No other actions.
   - `REVOKED` or 404: "This link isn't available. Please ask your therapist for a new one." Never say whether it
     ever existed.
2. **Send the code** (`POST …/code`): "We've sent a 6-digit code to the email your therapist has for you. It lasts for
   10 minutes." Never show or hint at the email address. "Send a new code" appears after the `resendAfterSeconds`
   countdown.
3. **Enter the code** (`POST …/verify`): six boxes (paste and the phone's "from Mail" suggestion must work). Wrong
   code: "That code didn't work. Please check it and try again." Too many tries: "Too many tries for now. Please wait
   15 minutes." Keep the returned client token **in memory only** (not localStorage or cookies), and greet them by
   first name: "Hi Alex."
4. **Choose** (`GET …/options`), one thing at a time, skipping any step with only one option:
   - **Kind of session** (e.g. "Session, 50 min").
   - **Where:** in person (with the address) or video call.
   - **Day**, then **time**: show only days with times; times as buttons ("10:00").
   - **Time zones:** show times in the therapist's time zone (`timeZone`). If the client's device is in a different
     zone, add a line such as "Times are UK time (London)." Don't silently convert.
   - Then a summary and one primary button: **Book Thursday 7 October, 10:00**.
5. **Booked** (`POST …/book`): "You're booked." Day, time, length, place (address, or "Video call: your therapist will
   send the details"). Buttons: **Add to calendar** (generate an `.ics` file in the page), and the option to cancel or
   move, showing "You can cancel or move this until Tuesday 6 October, 10:00" (`canCancelUntil`). Also mention a
   confirmation email is on its way.
   - `409` while booking: "That time has just been taken. Please choose another." Return to the times, refreshed.
6. **Coming back later** (link in their confirmation email, or the same link): code step again, then the booking
   (`GET …/session`) with **Cancel** and **Move to another time**:
   - Cancel asks first: "Cancel your session on Thursday 7 October at 10:00?" Buttons "Keep it" / "Cancel session".
     Then "Your session is cancelled," with the option to choose another time if the link is still active.
   - Move goes back to choosing a time (`POST …/session/move`).
   - After the notice period (`409`): "It's too close to the session to change it here. Please contact Sam Taylor
     Therapy." No buttons that won't work: hide cancel and move once past `canCancelUntil`.

When the client token expires (30 minutes), quietly go back to the code step with a short explanation.

## Privacy and safety (non-negotiable)

- Before the code is verified, show **nothing** about the client: no name, email, phone, past sessions.
- Never put the token, code, client token or any personal detail in analytics, logs, error reports or page titles.
  Use no third-party trackers or ad pixels on these pages.
- `noindex, nofollow` on every booking page; no link previews that reveal details (generic Open Graph text only:
  "Book a session on melfi").
- Don't store anything in the browser beyond the current visit.
- Only call the backend's `/public/b/{token}/...` endpoints. No other melfi APIs, no Clerk sign-in for clients.

## Voice

British English, sentence case, calm and kind. Short sentences. Suggest, never pressure (no countdown timers, no
"only 2 slots left"). Buttons say what happens ("Send my code", "Book Thursday 10:00", "Keep it"). The product name is
always lowercase: **melfi**, and the page is about the therapist, so use the therapist's name more than melfi's.

## Design (match the app)

- **Colours:** ink `#1c1906` (text), paper `#fefefa` (background), white `#ffffff` (cards), yellow `#ffe100` for the
  one primary action per screen (pressed `#ffed6a`). Muted text: ink at 60% opacity; hairlines ink at 10%.
- **Type:** Lora Medium for headings, Lexend for body (Lexend Bold for labels and buttons). Large, comfortable sizes.
- **Shapes:** pill buttons; cards with about 24px rounded corners; a chosen option flips to ink with paper text.
- **Motion:** gentle fades only, and none when the device asks for reduced motion.
- **Mobile first:** single column, thumb-reachable buttons, at least 44px touch targets.

## Accessibility

Works fully with a keyboard and screen readers: real buttons and labels, the code input announced as one field,
errors announced when they appear, visible focus, text that scales up without breaking, colour contrast to WCAG AA.

## Test before launch

- Unknown, expired, revoked and used links each show the right message.
- Code: resend countdown, wrong code, too many tries, expired code.
- Booking: a time taken in the meantime (`409`), times shown in the right zone when the client's device is elsewhere.
- Cancel and move before the notice limit work; after it, the buttons are gone and the message explains why.
- Nothing personal appears before verification (check the page source and network responses too).
- Works on a small phone, with large text, and with VoiceOver/TalkBack.
