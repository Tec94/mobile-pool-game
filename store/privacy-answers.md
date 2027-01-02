# Privacy answers: free build with the one-time unlock, online play and sign-in (1.2.0)

For Google Play Data Safety and the App Store privacy label. Same facts as `PRIVACY.md`. "CHECK" = not confirmed from the code.

What leaves the device (no SDK for analytics, ads or tracking is in the native apps; Sentry's SDK sends crash reports only, `src/crash.ts`; the iPhone app's own play counts are `src/account/counts.ts`):

| Data | Play type | App Store type | When | Sent to |
| --- | --- | --- | --- | --- |
| Random account id (26 chars, `src/account/account.ts`) | Personal info > User IDs | Identifiers > User ID | Every launch once a RevenueCat key is set (`unlock.ts` configure); with saves after a link or purchase | RevenueCat; our Worker |
| Purchase history | Financial info > Purchase history | Purchases > Purchase History | On a purchase or restore | RevenueCat (from Apple / Google) |
| Game progress: profile, scenarios, daily, learn, tournament files (no settings) | App activity > Other actions | User Content > Gameplay Content | Only after the player links a device or buys (`sync` in `account.json`) | Our Worker (`PUT /api/save`, D1) |
| Online profile: public id, friend code, display name (none under 13), terms version, last seen | Personal info > User IDs; App activity > Other user-generated content (the name) | Identifiers > User ID; User Content > Other User Content (the name) | First Online visit (needs the unlock) | Our Worker (`players`) |
| Age band (never the age) | Personal info > Other info | Other Data > Other Data Types | First Online visit, or first sign-in | Our Worker |
| Friends, blocks, reports (who reported whom) | App activity > Other user-generated content | User Content > Other User Content | When the player adds, blocks or reports | Our Worker |
| Matches, cups, ratings, board scores, ranked shot stats | App activity > Other actions | User Content > Gameplay Content | Online play | Our Worker |
| Email address | Personal info > Email address | Contact Info > Email Address | Only a sign-in with an emailed code (optional, not under 13) | Our Worker (`logins`); the code is sent through Cloudflare Email Service |
| Apple or Google account id (and Apple's refresh token, kept only to revoke it) | Personal info > User IDs | Identifiers > User ID | Only a Sign in with Apple or Google (optional) | Our Worker (`logins`) |
| Push token | CHECK (Device or other IDs) | CHECK (Identifiers > Device ID) | When notifications are allowed | Our Worker (`push`), Expo's push service |
| Device and store details the RevenueCat SDK sends | CHECK (RevenueCat's Data Safety guide) | CHECK (RevenueCat's privacy label guide) | With the RevenueCat calls | RevenueCat |
| Crash reports: the error and its stack, app version, phone model, system, language, time zone, the phone's state (screen, memory, storage, battery, connection), random install and launch numbers | App info and performance > Crash logs, Diagnostics; CHECK Device or other IDs for the install number | Diagnostics > Crash Data; CHECK Other Diagnostic Data for the phone's state | The app crashes, freezes (Android) or hits an error (not the web app or the App Clip) | Sentry |
| Play counts: opened the game, started a match against the AI, saw the full game offer, made a purchase; days since the first day; the server adds the time and the country | None: the Android app sends none | Usage Data > Product Interaction (the country: Location > Coarse Location) | iPhone only, after the player says yes, each at most once a day | Our Worker (`events`, name `ios`) |
| Gifts and news: the game asks which ones are on (`src/account/broadcast.ts`); the request holds no id and no data | None: nothing about the player is sent or kept | None, for the same reason | The Play screen shows, or the app comes back to it, at most once in 5 minutes (sooner after a call that failed) | Our Worker (`GET /api/broadcasts`) |

- Linked to the user: yes, all of it but the play counts (Apple: Product Interaction and Coarse Location are "not linked to you", not used for tracking, purpose Analytics) and the crash reports (Apple: Crash Data is "not linked to you", not used for tracking, purpose App Functionality; Play: collected, not shared, required, purpose App functionality). The email address only for a player who signs in with an emailed code. Chat lines are not collected: they pass through the server and are never stored.
- Used for tracking: no. Shared with third parties for their own use: no; RevenueCat and Sentry are service providers (CHECK the Play "sharing" answer for them).
- Purpose: App functionality (cloud save between devices, the unlock). Analytics: the iPhone app's play counts only. Nothing for ads or personalisation.
- Required or optional: the id and purchase history are required for the unlock; progress is sent only after a link or purchase (Play: CHECK whether to mark it optional, since a purchase turns it on).
- Encrypted in transit: yes. The app calls `https://runout.win` (`src/account/device.ts`); the RevenueCat and Sentry SDKs use HTTPS.
- Deletion: in the app, Settings > Account > Delete account (`POST /api/forget` deletes the save, link codes, online profile, friends, boards, push tokens and sign-ins, and revokes Apple tokens when the Apple secrets are set). Or https://runout.win/delete. Or email support@runout.win with the recovery key. Play "delete account" web link: https://runout.win/privacy (CHECK that Play takes a page that explains the steps).
- Ratings, and the crash reports Apple and Google collect themselves: not by the app (CHECK that neither form wants them declared). The app's own crash reports are in the table.
- Kept: until the player deletes the cloud save; play counts as long as the game is made, and Delete account cannot reach them, since they hold no id; link codes last 10 minutes; crash reports 30 days (Sentry's Developer plan), and Delete account cannot reach them, since they hold no account id.
- Sentry project settings: turn on Security & Privacy > Prevent Storing of IP Addresses (the app already asks for none: `sendDefaultPii: false`). Also add the Advanced Data Scrubbing rule Remove > Anything > `$user.geo.**`: Sentry works out the country and city from the sender's address and keeps them, even with that switch on (seen in a test report, 2026-12-23).
- The App Clip: no purchases (no RevenueCat key) and no cloud save (CHECK the Clip has no Settings > Account).
