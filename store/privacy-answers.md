# Privacy answers: free build with the one-time unlock

For Google Play Data Safety and the App Store privacy label. Same facts as `PRIVACY.md`. "CHECK" = not confirmed from the code.

What leaves the device (the native apps have no analytics, ads or tracking SDK):

| Data | Play type | App Store type | When | Sent to |
| --- | --- | --- | --- | --- |
| Random account id (26 chars, `src/account/account.ts`) | Personal info > User IDs | Identifiers > User ID | Every launch once a RevenueCat key is set (`unlock.ts` configure); with saves after a link or purchase | RevenueCat; our Worker |
| Purchase history | Financial info > Purchase history | Purchases > Purchase History | On a purchase or restore | RevenueCat (from Apple / Google) |
| Game progress: profile, scenarios, daily, learn, tournament files (no settings) | App activity > Other actions | User Content > Gameplay Content | Only after the player links a device or buys (`sync` in `account.json`) | Our Worker (`PUT /api/save`, D1) |
| Device and store details the RevenueCat SDK sends | CHECK (RevenueCat's Data Safety guide) | CHECK (RevenueCat's privacy label guide) | With the RevenueCat calls | RevenueCat |

- Linked to the user: yes, all of it, to the random id only. No name, email or other identity is collected.
- Used for tracking: no. Shared with third parties for their own use: no; RevenueCat is a service provider (CHECK the Play "sharing" answer for it).
- Purpose: App functionality (cloud save between devices, the unlock). Nothing for analytics, ads or personalisation.
- Required or optional: the id and purchase history are required for the unlock; progress is sent only after a link or purchase (Play: CHECK whether to mark it optional, since a purchase turns it on).
- Encrypted in transit: yes. The app calls `https://runout.win` (`src/account/device.ts`); the RevenueCat SDK uses HTTPS.
- Deletion: in the app, Settings > Account > Delete cloud save (`POST /api/forget` deletes the save and its link codes). Or email support@runout.win with the recovery key. Play "delete account" web link: https://runout.win/privacy (CHECK that Play takes a page that explains the steps).
- Crash reports and ratings: collected by Apple and Google, not by the app (CHECK that neither form wants them declared).
- Kept: until the player deletes the cloud save; link codes last 10 minutes.
- The App Clip: no purchases (no RevenueCat key) and no cloud save (CHECK the Clip has no Settings > Account).
