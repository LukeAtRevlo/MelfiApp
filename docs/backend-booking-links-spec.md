# Melfi API: booking links and the client booking page (proposed)

A spec for the endpoints still to build so therapists can send a client a **booking link**, and the client can book,
cancel or move a session on the website (**melfi.care**). Same conventions as the main API doc: base path
`/api/v1`, JSON bodies, ISO dates, `H:mm` times, the same error shape (`{ timestamp, status, error, message, path }`).

Two kinds of endpoint:

- **Therapist endpoints** (`/booking-links`, `/session-types`, `PATCH /schedule`): called by the app, with the Clerk
  token, exactly like the existing API.
- **Public endpoints** (`/public/b/{token}/...`): called by the website for a client, **without** Clerk. The link token
  identifies the booking link; after a one-time code, a short-lived client token authorises the rest.

## Contents

- [What has to exist first](#what-has-to-exist-first)
- [Booking links (therapist)](#booking-links-therapist)
- [Free times (the rules)](#free-times-the-rules)
- [Public booking flow (client, on melfi.care)](#public-booking-flow-client-on-melficare)
- [Emails](#emails)
- [Security and privacy](#security-and-privacy)
- [Open questions](#open-questions)

---

## What has to exist first

The booking page needs these on the server (today they live only on the therapist's phone).

### Session types: built

Already in the API (`/session-types`, with `position` and `pricePence`, and `sessionTypeId` on sessions). The booking
page offers the link's `sessionTypeIds` using each type's `durationMinutes`. The app creates a first type ("Session",
50 minutes) for a new account if it has none.

### Booking rules and time zone: `PATCH /schedule`

Add these fields to the schedule (returned by `GET /schedule`, changed with `PATCH /schedule`, which changes only the
fields sent; `PUT /schedule` keeps replacing the week's slots):

| Field | Type | Default | Notes |
|---|---|---|---|
| `timeZone` | IANA name | `"Europe/London"` | **Required for everything below.** Times of day in slots and overrides are in this zone. The app sends the phone's zone. |
| `dailyLimit` | int 1 to 12 | 4 | Clients aren't offered times on a day already at the limit. |
| `bufferMinutes` | 0, 10, 15, 20, 30 | 15 | Kept clear before and after every session. |
| `cancellationNoticeHours` | 0, 12, 24, 48, 72 | 24 | Clients can cancel or move themselves until this many hours before; 0 means any time. |
| `minimumNoticeHours` | 0 to 168 | 12 | Times sooner than this aren't offered (see open questions). |

---

## Booking links (therapist)

A booking link offers **one client** a choice of session types, places and days. The client opens
`https://melfi.care/b/{token}`.

### Booking link object

```json
{
  "id": "7d1c…",
  "url": "https://melfi.care/b/3kf9Qm…",
  "clientId": "c474…",
  "sessionTypeIds": ["…"],
  "placeIds": ["…"],
  "dates": ["2026-10-07", "2026-10-08"],
  "status": "ACTIVE",
  "bookedSessionId": null,
  "createdAt": "2026-10-06T09:12:00Z",
  "expiresAt": "2026-10-20T23:59:59Z"
}
```

| Field | Notes |
|---|---|
| `url` | Built by the server from the token. **The token itself is only ever returned inside `url`, once, on creation**; later reads return the same `url`. |
| `status` | `ACTIVE`; `USED` (a session was booked through it); `EXPIRED` (past `expiresAt`, or every offered date has passed); `REVOKED`. |
| `bookedSessionId` | The session booked through it, once `USED`. |
| `expiresAt` | End of the last offered date in the therapist's time zone, or 30 days after creation, whichever is sooner. |

### `POST /booking-links`

```json
{
  "clientId": "c474…",
  "sessionTypeIds": ["…"],
  "placeIds": ["…"],
  "dates": ["2026-10-07", "2026-10-08", "2026-10-09"]
}
```

| Field | Rules |
|---|---|
| `clientId` | Required; one of the therapist's clients (every client has an email, where the code is sent). |
| `sessionTypeIds` | Required, at least one; the therapist's own active session types. |
| `placeIds` | Required, at least one; the therapist's own active places. |
| `dates` | Required, 1 to 62 dates, today or later (therapist's time zone). |

**201**: the link. **400**: messages in the usual plain-English style. A new link for a client doesn't cancel older
ones.

### `GET /booking-links?clientId=…`

The therapist's links, newest first; `clientId` optional. Lets the app show "waiting to book" or "booked".

### `DELETE /booking-links/{id}`

Revokes it (status `REVOKED`). A session already booked through it stays. **204**.

---

## Free times (the rules)

One implementation used by the public page (and later by `GET /availability` for the app). A start time is offered
for a session type of length `L` at place `P` on date `D` when **all** of these hold:

1. **Working hours:** `D`'s hours (its override if there is one, else the weekday's slots) contain the whole
   `[start, start + L)`, in one slot whose `locationIds` include `P`.
2. **Grid:** starts are on the hour and half hour (`:00`, `:30`) in the therapist's time zone.
3. **Clear of sessions:** no non-cancelled session overlaps `[start − buffer, start + L + buffer)`.
4. **Daily limit:** the therapist has fewer than `dailyLimit` non-cancelled sessions on `D`.
5. **Notice:** `start` is at least `minimumNoticeHours` from now.
6. **Offered:** `D` is in the link's `dates`, the type in `sessionTypeIds`, the place in `placeIds`.
7. **Calendars (later):** clear of busy times from connected Google / Outlook calendars, when calendar sync exists.

Times are computed in the therapist's `timeZone` (clock changes handled), and returned as exact moments with offsets.

---

## Public booking flow (client, on melfi.care)

No Clerk token. Every response is `Cache-Control: no-store`.

### `GET /public/b/{token}`

What the page shows **before** verification. **Nothing personal about the client.**

```json
{ "status": "ACTIVE", "therapistName": "Sam Taylor Therapy", "expiresAt": "2026-10-20T23:59:59Z" }
```

`therapistName` is the therapist's `displayName` (their chosen public name), so the client knows who sent it.
`status` may be `ACTIVE`, `USED` (still lets them verify to manage their booking), `EXPIRED` or `REVOKED`.
**404** for a token that doesn't exist (never reveal whether it ever did).

### `POST /public/b/{token}/code`

Emails a 6-digit code to **the email the therapist has for this client**. Body empty. Always responds the same way
(never reveals the address): **202** `{ "sentTo": "the email your therapist has for you", "resendAfterSeconds": 30 }`.

Limits: one code per 30 seconds; 5 per hour per link; codes last 10 minutes.

### `POST /public/b/{token}/verify`

```json
{ "code": "482913" }
```

**200**: `{ "clientToken": "…", "expiresInSeconds": 1800, "clientFirstName": "Alex" }`. The website sends it as
`Authorization: Bearer <clientToken>` on the calls below. It works only for this link.
**400** `"That code didn't work. Please check it and try again."` after a wrong code; after 5 wrong codes the link
is locked for 15 minutes (**429**).

### `GET /public/b/{token}/options` (client token)

Everything the page needs to choose.

```json
{
  "therapistName": "Sam Taylor Therapy",
  "timeZone": "Europe/London",
  "sessionTypes": [{ "id": "…", "name": "Session", "durationMinutes": 50 }],
  "places": [
    { "id": "…", "type": "IN_PERSON", "name": "Clinic", "address": "1 High St" },
    { "id": "…", "type": "REMOTE", "name": "Zoom", "address": null }
  ],
  "times": [
    {
      "sessionTypeId": "…",
      "placeId": "…",
      "startDateTime": "2026-10-07T10:00:00+01:00",
      "endDateTime": "2026-10-07T10:50:00+01:00"
    }
  ],
  "cancellationNoticeHours": 24
}
```

`times` follows [the rules](#free-times-the-rules), soonest first. Addresses are shown only after verification.

### `POST /public/b/{token}/book` (client token)

```json
{ "sessionTypeId": "…", "placeId": "…", "startDateTime": "2026-10-07T10:00:00+01:00" }
```

Re-checks the time against the rules at the moment of booking. **201**: the session as the client sees it (below);
the link becomes `USED`. **409** `"That time has just been taken. Please choose another."` **400** if the time isn't on
offer.

### `GET /public/b/{token}/session` (client token)

The session booked through this link, so they can come back to it:

```json
{
  "id": "…",
  "status": "BOOKED",
  "sessionType": { "name": "Session", "durationMinutes": 50 },
  "place": { "type": "IN_PERSON", "name": "Clinic", "address": "1 High St" },
  "startDateTime": "2026-10-07T10:00:00+01:00",
  "endDateTime": "2026-10-07T10:50:00+01:00",
  "canCancelUntil": "2026-10-06T10:00:00+01:00"
}
```

**404** if nothing has been booked through the link.

### `POST /public/b/{token}/session/cancel` (client token)

Cancels it (session status `CANCELLED`, the link becomes `ACTIVE` again until it expires, so they can choose another
time). **409** `"It's too close to the session to cancel here. Please contact Sam Taylor Therapy."` once inside the
cancellation notice.

### `POST /public/b/{token}/session/move` (client token)

```json
{ "startDateTime": "2026-10-08T14:00:00+01:00", "placeId": "…" }
```

Moves it to another offered time (same rules, same notice limit as cancelling). **200** the updated session.
**409** for a taken time or inside the notice period.

---

## Emails

Sent by the backend (melfi's voice: British English, calm, short). Never include client notes.

| When | To | Contains |
|---|---|---|
| Code requested | Client | The 6-digit code, valid 10 minutes. No link details. |
| Booked / moved | Client | Day, time (with time zone), place (address or "video call, details to follow"), and a link back to the page to cancel or move. A calendar (`.ics`) attachment. |
| Booked / moved / cancelled by the client | Therapist | "Alex booked Thursday 7 October, 10:00". (Later, also a push notification to the app.) |
| Cancelled | Client | Confirmation. |

---

## Security and privacy

- **Tokens:** at least 128 bits of randomness, URL-safe (e.g. 22 characters of base62). **Store only a hash** of the
  link token; compare with a constant-time check. Client tokens are short-lived and scoped to one link.
- **No enumeration:** unknown tokens get a plain **404**; responses never reveal the client's name, email or phone
  before verification.
- **Rate limits:** on code sending, code checking (above) and `GET /public/b/{token}` per IP.
- **CORS:** allow only `https://melfi.care` (and the website's preview domains) on `/public/**`.
- **Data:** the website only ever receives what's shown above. Client notes and other clients' data never leave the
  therapist endpoints. Log no codes or tokens.
- **Auditing:** record when links are created, verified, used, revoked; when sessions are booked, moved or cancelled
  by a client.

---

## Open questions

1. **Minimum notice:** default 12 hours before a time can be booked? (A therapist setting, `minimumNoticeHours`.)
2. **One booking per link:** proposed. A therapist who wants several bookings sends another link.
3. **Moving inside the notice period:** proposed as not allowed, same as cancelling.
