# Automated app tests (Maestro)

These flows drive the real app on an Android phone or emulator, tap through the main journeys and check
what's on screen. The full checklist, including everything that needs a person, is
`docs/testing/manual-test-plan.md` (rows marked **[auto]** are covered here).

| Flow | What it checks |
| --- | --- |
| 01-sign-up-and-setup | New account by email (Clerk test code), name, places, hours, capacity, Today |
| 02-add-client | Add a client, open their page |
| 03-book-session | Book the client at 10:00 on a weekday two or more days ahead |
| 04-move-and-cancel | Find it with Go to a date, move it to 11:00, cancel it (keeping it first) |
| 05-booking-link | Create a booking link and open the share sheet |
| 06-schedule-settings | Daily limit, buffer, minimum notice, cancellation notice |
| 07-one-off-day | Swipe the calendar to next month, change one date |
| 08-free-times-and-notifications | Free times from the server, notifications screen |
| 09-sign-out-and-in | Sign out and back in: straight to Today, client still there |
| 10-delete-account | Delete the test account, so the next run starts fresh |

## One-time setup (Windows)

1. **Java 17+**: already installed on this PC.
2. **Maestro**: follow https://docs.maestro.dev/getting-started/installing-maestro/windows (download the
   zip, unzip it, add its `bin` folder to your PATH). Check with `maestro --version`.
3. **A device**:
   - *Your phone*: Settings → About phone → tap Build number 7 times → Developer options → turn on
     **USB debugging**. Plug it in and accept the prompt. `adb devices` should list it.
   - *Or an emulator* from Android Studio's Device Manager.
4. **The app**: install the latest preview APK on that device (package `app.melfi`).

## Running

```bash
maestro test .maestro                       # every flow, in order
maestro test .maestro/flows/02-add-client.yaml   # one flow (needs the account from 01)
maestro studio                              # point-and-click helper for writing new steps
```

The test account is `melfi-e2e+clerk_test@example.com` by default. Clerk's development instance accepts the
code `424242` for any address containing `+clerk_test`, so no real email is involved. Use a different one
with `maestro test -e EMAIL=you+clerk_test2@example.com .maestro`.

## Good to know

- **Real backend.** The flows use the Railway backend, like the app does. Flow 10 deletes the account at the
  end, so nothing is left behind.
- **If a run stops halfway**, the test account still exists, and flow 01 will then sign in rather than sign
  up. Run `maestro test .maestro/flows/10-delete-account.yaml` (or delete the user in Clerk), then start
  again.
- **The paywall.** While the server lets everyone in, there's no paywall. Once it's switched on, a test
  account needs access first (for example a RevenueCat promotional entitlement), or flow 01 stops at the
  paywall.
- **Times.** Bookings use the default hours (weekdays 09:00–12:00 and 13:00–17:00), so flows 03–04 pick a
  weekday at least two days ahead.
- **Changing screens.** Flows find things by their visible words or labels, and text boxes by a test id made
  from their label ("First name" → `first-name`, see `TextField`). If you reword a button, update the flows.
