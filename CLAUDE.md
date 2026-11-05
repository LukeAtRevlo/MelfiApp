@AGENTS.md

# melfi app

A calm diary app for therapists: set working hours, protect daily capacity, keep buffers between
sessions, send clients magic booking links, and get gentle weekly insights.

## Design (required for all UI work)

- Follow `DESIGN.md` for every screen and component: colours, type, shapes, motion and copy.
- Use values from `src/theme.ts` (colors, fonts, fontSizes, space, radii, shadows, motion).
  Never hard-code colours, font names, sizes or radii in components.
- Reference screens are the phone mock-ups on the marketing website (https://melfi.care/#features).
  Match their layout and feel when building the same screens.
- Build shared components (Button, Card, ListRow, Badge, Toggle, ProgressBar, Highlight) once and
  reuse them rather than restyling per screen.
- Respect Reduce Motion and font scaling on every screen.

## Copy

British English, sentence case, calm and kind. Suggest, never pressure. See DESIGN.md section 7.
The product name is always lowercase: melfi.

## Privacy rules (never break)

- Never send client details (names, notes, contact info, anything identifying) to an AI model.
  AI insights use schedule totals only. This is a public promise on the website.
- Client booking pages never show anything personal about the client (no name, email or other details).
  There is no one-time code: anyone with a booking link can book once.
