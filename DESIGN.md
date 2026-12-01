# melfi design guide

How melfi looks, moves and speaks. Taken from the marketing website, so the app and the site
feel like one product. Exact values live in `theme.ts`; this file explains when and why to use them.

**The feeling we want:** calm, warm and uncluttered. A quiet paper diary, not a busy dashboard.
Lots of space, few colours, soft shapes, and one bright yellow accent used sparingly.

---

## 1. Colour

| Token | Hex | Use for |
|---|---|---|
| `ink` | `#1c1906` | All text, dark buttons, selected states, dark sections. Never use pure black. |
| `paper` | `#fefefa` | App background. Never use pure white for full screens. |
| `white` | `#ffffff` | Cards and inputs sitting on `paper`. |
| `yellow` | `#ffe100` | Primary buttons, the brand dot, highlights, the one thing you want tapped. |
| `yellowLight` | `#ffed6a` | Pressed / hover state of yellow buttons. |
| `green` | `#81e686` | Success and positive states ("Synced"). Not for completed sessions, which use an ink tick. |
| `mint` | `#cdf5cf` | Soft badges ("3 months free", "Coming soon"). An opaque tint of `green`, so it looks the same on light or dark. |

**Ink at lower strength** for hierarchy instead of greys:

| Token | Strength | Use for |
|---|---|---|
| `inkSoft` | 70% | Body copy and descriptions |
| `inkMuted` | 60% | Secondary info, captions |
| `inkFaint` | 50% | Small labels ("Suggested for you", "Custom hours") |
| `inkDisabled` | 40% | Disabled or unavailable items |
| `inkLine` | 10% | Borders, dividers, empty progress bars |
| `inkWash` | 5% | Subtle fills (neutral chips, busy calendar blocks) |

**Rules**
- Yellow is an **accent**, not a text colour. Yellow text on paper is unreadable. Put ink text *on* yellow instead.
- One yellow thing per screen area. If everything is yellow, nothing stands out.
- Dark sections (`ink` background) use `paper` text, and yellow for the emphasised italic word.
- One gradient only: `gradients.insight` (ink easing into a warmer dark) for the insight card. Don't add others.

---

## 2. Type

Two fonts, both from Google Fonts:

- **Lora** (serif): headings, screen titles, big numbers, the logo. Weights 400 and 500, plus italic.
- **Lexend** (sans): everything else, including body, buttons, labels and inputs. Weights 400 and 700.

**Scale** (a notch smaller than the website's: Lexend is wide with tall lowercase letters, so on a phone 15 reads
like other apps' 17):

| Token | Size | Font | Use for |
|---|---|---|---|
| `caption` | 12 | Lexend | Labels, badges, timestamps |
| `body` | 15 | Lexend | Default text, buttons |
| `lead` | 19 | Lexend | Intro text, feature descriptions |
| `title` | 25 | Lora 500 | Card titles, day names, section titles |
| `heading` | 34 | Lora 500 | Screen headings |
| `display` | 44 | Lora 500 | Onboarding and hero moments only |

**Text scaling:** reading text grows with the phone's text size, with no cap. Fixed-size controls (tab bar,
segmented controls, day pills, badges, buttons, chips) cap it at `maxTextScale` (1.5×) so they don't break.

**Signature touches**
- **One italic word** in a heading for warmth: "Your diary, *your way*." / "Ready for a *calmer* week?" Use Lora italic, at most once per heading.
- **Big numbers in Lora**, like session counts, the daily limit and hours ("*5* a day", "*42* hours").
- **Marker highlight:** the key phrase or number sits on a yellow band covering the lower 45% of the line, like a highlighter pen (see `highlight` in `theme.ts`). Use it for the single most important fact in a card.
- Headings are sentence case and usually end with a full stop: "Protect your capacity."

---

## 3. Shape and space

**Corner radius**

| Token | Radius | Use for |
|---|---|---|
| `pill` | full | Primary buttons, badges, chips, toggles, time pills |
| `card` | 24 | Cards and sheets |
| `row` | 16 | List rows, time slots, inputs, items inside cards |
| `small` | 12 | Full-width buttons inside cards, small tiles |

**Borders:** hairline, 1px of `inkLine` (ink at 10%). No heavy outlines.

**Shadows and depth:** soft and layered, and always meaningful: height shows what matters now. Three levels, from `shadows` in `theme.ts`:

| Token | Use for |
|---|---|
| `floating` | Things over scrolling content: the tab bar |
| `lifted` | The one hero card on a screen: the insight card |
| `card` | Items still to come in a list: upcoming session cards, icon buttons |

Things that are done or in the past sit **flat** in an `inkWash` card with no shadow, so they visibly recede. Never add a shadow just for decoration.

**Spacing:** 4-point grid. Common steps: 4, 8, 12, 16, 20, 24, 32, 48. Screens get 16–20 side padding. Be generous: when in doubt, add space rather than a divider.

---

## 4. Components

These match the phone mock-ups on the website, which are the reference screens.

**Buttons**
- **Primary:** yellow fill, ink **bold** Lexend text, pill shape. Pressed: `yellowLight`. One per screen.
- **Dark:** ink fill, paper text. Used for confirm actions ("Confirm booking", "Book Wed 10:00"). Pill shape, or the `small` radius when full-width inside a card.
- **Quiet:** ink at 5% fill, ink text, pill. Secondary actions inside insight cards.
- Text links: ink, with a yellow 2px underline on press or hover. For small, secondary actions beside a heading (e.g. "Back to today"); use `TextLink`.

**Cards:** `white` (or white at 80% on paper) with the `card` radius and 16–20 padding. A card title uses Lora `title`.

**List rows** (time slots, sessions, reminders): `paper` fill, 1px `inkLine` border, `row` radius, 16 padding. Bold label on the left, time or value in `inkMuted` on the right.

**Selection:** a selected choice flips to **ink fill with paper text** (day picker, time slots, billing toggle). The recommended choice is **yellow** with a small ink "Best fit" pill.

**Badges:** small pill, 12 text. `mint` for positive ("Synced", "Coming soon"); ink with paper text for emphasis ("Best fit").

**Segmented control:** two or three views of one screen (Schedule: Hours / Booking). A `white` pill with an `inkLine` border; the chosen option is an ink pill with paper text, like the tab bar. Use it to split a screen by job, not for settings.

**Add rows:** a dashed `inkLine` outline with a plus and a bold label ("Add a place"), under the list it adds to.

**Toasts:** a short message after something happens ("Booked Thu 10:00 with Alex"), floating just above the tab bar: an ink card with paper text and at most one action in yellow bold, usually **Undo**. They fade in, are read out by screen readers, and leave after about 4 seconds (6 with an action). Use `useToast()`; never for errors that need fixing (show those where they happened).

**Toggles:** ink track with a paper knob when on; `inkLine` track when off.

**Progress:** 10 tall, pill ends, ink fill on an `inkLine` track. Segmented version for daily capacity (one segment per session, or a smooth fill above six so it keeps a fixed width). Sessions past capacity extend the bar in yellow after a small gap, so an over-full day is longer as well as coloured.

**Week strip:** Monday to Sunday, swiped left or right a week at a time (no arrows), each day a pill with its initial and date, and a small capacity bar underneath. Selected day: ink pill, paper text. Today, when another day is selected: `inkLine` pill.

**Session cards:** start time in Lora (`lead`) in a left column with the length in `caption` below; the card holds the client (bold) and location (icon plus `caption`: a pin for a place, a video icon for remote). Upcoming: `white` with the `card` shadow; the next one gets an ink "Up next" badge. Done: `inkWash`, no shadow, muted text, and a bold "Done" with a solid ink tick circle. On a day in progress, sessions still to come are listed first (the next one at the top), then finished ones under an "Earlier today" label.

**Tab bar:** a `white` pill floating above the content with the `floating` shadow. The active tab is an ink pill with paper icon and label. Beside it, the same height, sits the yellow round "New session" button with an ink plus: the app's main action, on every tab. Scrolling screens pad their bottom so the last item clears it.

**Icon buttons:** 44×44 `white` circle with the `card` shadow and one ink Lucide icon (for example Settings). Always give them an accessible label.

**Sheets:** native bottom sheets (Expo Router routes with `presentation: "formSheet"`), sized to their content, with a grabber and the `card` corner radius. Content goes in `SheetScreen`: a Lora `title` at the top (not a native header, which Android doesn't support in sheets) and full-width actions at the foot, the confirming one `dark`. Use a sheet for one focused task; keep the page behind it as the overview. Sheets with scroll wheels turn off swipe-to-dismiss and offer Cancel. A sheet can only have **one** scrolling area (one wheel or list): a second one beside it won't scroll properly on iOS, so show one at a time (as the hours sheet does with its From / To tiles).

**Grouped lists:** related rows in one `white` card with a hairline border and hairlines between rows (`ListRow`, `ToggleRow`). A small uppercase `inkFaint` label sits above each group.

**Buffers and breaks:** shown as a diagonal-striped strip (ink at 6%) so protected time reads as "kept clear" rather than empty.

**Other calendars' events** (Google, Outlook): no fill, a dashed `inkLine` outline, `inkMuted` title, and the calendar's name underneath in `caption` with a calendar icon. The time column shows the start and "to" the end. They sit quietly between melfi's own sessions (grey fill is reserved for completed sessions).

**Insight cards:** small label ("Week look-ahead"), one or two sentences, then one action chip. The most important insight gets the dark gradient card (`gradients.insight`, `lifted` shadow): `paperSoft` label, `paper` text, the key fact in yellow Lora italic, and a yellow action. The rest are flat with quiet actions.

**Icons:** [Lucide](https://lucide.dev), 2px stroke, rounded caps. Animated Lucide icons (lucide-animated) for moments of delight, played once on entry or on press.

---

## 5. Brand marks

- The name is always lowercase: **melfi**. Never "Melfi" or "MELFI" in the UI.
- The logo is "melfi" in Lora 500 followed by a **yellow brush dot** as the full stop. The dot is a slightly irregular hand-painted circle, not a perfect one (path in `theme.ts`).
- The dot can turn into a heart as a small moment of delight: on the splash screen, after a first booking, or when the week is saved. Don't overuse it.
- App icon: white tile, ink "m" in Lora, yellow dot.

---

## 6. Motion

Gentle and springy, never flashy.

- **Entrances:** fade in and rise about 16–24px, 800–900ms, easing `(0.16, 1, 0.3, 1)` (fast start, soft landing). Stagger lists by about 120ms.
- **Playful moments** (heart, confirmations): a slight overshoot, easing `(0.34, 1.56, 0.64, 1)`.
- **UI state changes** (toggles, selection, bars appearing): about 300ms.
- **Pages and tabs:** tabs cross-fade over about 300ms (the tab navigator's native fade). Content that swaps in place slides in about 24px from the side it moved towards while fading, over about 400ms with the entrance easing: a later date from the right, an earlier one from the left; Booking from the right of Hours. Lists inside it (the day's sessions) then rise in one by one, about 120ms apart, after the summary line. Use `FadeIn` with a `direction`, and `staggeredEntering` for list items. Everything starts hidden on the first frame, so nothing flashes before it animates.
- **Always respect Reduce Motion.** When it's on, skip movement and just show the end state.

---

## 7. Voice and copy

melfi talks like a kind, organised colleague.

- **British English:** colour, favourite, organise, cancelled, diary (not calendar where "diary" fits).
- **Short and plain.** One idea per sentence. No jargon.
- **Warm, never pushy.** Suggest, don't instruct: "Could you keep Friday afternoon a little lighter?", not "You are overworking."
- **No guilt, no alarm.** Busy weeks are normal. Offer one simple next step, never a list of problems.
- **Numbers make it real:** "22 sessions", "near full for three weeks", "six weeks without a day off".
- Sentence case everywhere, including buttons: "Book a session", "Add to calendar".
- Buttons say what happens: "Lower Friday to 3", not "OK".
- Avoid exclamation marks. The occasional ✨ in a friendly client message is fine.

---

## 8. Privacy rules (product promises, never break these)

- **AI never sees client details.** Insights are written from schedule totals only (session counts, capacity, hours, breaks). No client names, notes, contact details or anything that identifies a client may be sent to an AI model. This promise is published on the website.
- Client-facing booking pages never show anything personal about the client. There is no one-time code:
  anyone with a booking link can book once, so the page must stay safe to forward.
- Sessions added to Google or Outlook are titled "melfi session" by default. Client names go into calendar events only if the therapist turns on "Show client names in events", because calendars are shared and shown on lock screens.
- Therapy is sensitive: even "this person is a client" is private information. Never show client names in notifications on the lock screen without the therapist opting in.

---

## 9. Accessibility

- Text contrast: ink on paper, ink on yellow and paper on ink all pass comfortably. Yellow or mint text on light backgrounds does **not**; don't do it.
- Tap targets at least 44×44.
- Support Dynamic Type / font scaling; layouts should grow, not clip.
- Every icon-only button needs an accessible label.
- Never use colour alone to show state; pair it with text or an icon ("Full", a tick).
