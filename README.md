# Runout

An 8-ball and 9-ball pool game for iPhone, Android and the web: Expo (SDK 58), React Native Skia and TypeScript.

Status (2026-12-13): iOS 1.3.0 (build 20) is in TestFlight. Android 1.3.0 waits for its AAB upload to the Play
closed test. The web game is live at runout.win. Purchases go through RevenueCat paywalls (`src/account`): the full
game unlock and a 7-day week pass (`week_pass`).

From Home:

- **Quick match** against the AI, Rookie to Legend, and the Master (`src/ai`).
- **Pass and play**: two players on one phone.
- **Tournament**: a bracket of 4 or 8 AI players with their own styles (`src/tournament`).
- **Learn**: 13 lessons, each watched, guided, then played solo (`src/learn`).
- **Scenarios**: 9 packs of 12 set-piece tables, 3 stars each, opened by player level (`src/scenarios`).
- **Daily Table**: one scenario a day, the same for every player, with a streak (`src/daily`).
- **Cues**: 26 cues, all but two with their own trick, bought with coins or won by feats, levels, lessons and
  Career bosses; XP, coins and cue levels are in `src/progress`.

The **App Clip** (`targets/RunoutClip`, `src/clip.ts`) runs the same bundle as one 8-ball quick match. `npm run demo`
builds the whole game for the web into `site/public/play`, with the free slice locked until the web unlock; `site/` is the
runout.win page and waitlist (see `site/README.md`).

The physics engine is `src/physics/engine.ts`, pure TS. Game logic is in pure modules under `src/` with node tests
beside them; `App.tsx` wires them to React.

```
npm install
npm test           # every src and site test file
npm run typecheck
npm run frames -- out   # review pictures without a phone, see below
```

`npm run frames` draws the table, the balls in motion, the aim line and both whole screens to PNG files with the app's
own drawing code (`src/render`), at the pixel size of an iPhone 15. It also redraws the app icon and launch mark in
`assets/` from the same ball code, so they change only when the ball design does. The buttons are React Native views
and are not in these pictures.

## Getting it on your iPhone from Windows

xtool cannot build a React Native app itself: it only builds Swift packages. What it can do is sign any `.ipa` with your
Apple developer account and install it over USB. So GitHub's macOS runner builds an unsigned `.ipa`, and xtool signs and installs it.

### One-time setup

**iPhone**
1. Settings > Privacy & Security > Developer Mode: turn it on and restart. (The switch only appears after the first
   install attempt on some iOS versions; if it isn't there, do the install below, then come back.)

**Windows** (PowerShell)
1. `wsl --install -d Ubuntu` (as administrator) and restart if asked.
2. Install the **Apple Devices** app (`winget install 9NP83LWLPZ9K --source msstore`) and Python
   (`winget install Python.Python.3.13`, so `python.exe` is on PATH). Open Apple Devices once with the iPhone plugged in
   and unlocked, and tap **Trust** on the phone.
3. `winget install GitHub.cli`, then `gh auth login`.

Do not use usbipd to pass the phone into WSL: xtool hangs at `[Connecting] 100%` that way
([xtool#19](https://github.com/xtool-org/xtool/issues/19)). If the phone was bound before, run
`usbipd unbind --busid <BUSID>` as administrator.

**WSL** (open Ubuntu)
1. `sudo apt-get update && sudo apt-get install -y unzip git`, then clone this repo:
   `git clone https://github.com/Tec94/mobile-pool-game && cd mobile-pool-game`
2. Install xtool:
   ```
   curl -fL "https://github.com/xtool-org/xtool/releases/latest/download/xtool-$(uname -m).AppImage" -o xtool
   chmod +x xtool && sudo mv xtool /usr/local/bin/
   ```
   If it says FUSE is missing: `sudo apt-get install -y libfuse2`.
3. `xtool auth login`. Either mode works with the paid account: **0: API Key** (create one at App Store Connect >
   Users and Access > Integrations > App Store Connect API, role Developer, and give xtool the key ID, issuer ID and
   `.p8` file; uses only official APIs) or **1: Password** (Apple ID, password, 2FA code). You do not need Swift or
   `Xcode.xip`: those are only for building Swift apps with xtool.

### Each time you install

1. Build: GitHub > Actions > **iOS build** > Run workflow > Release (about 15 to 25 min). Or from a terminal:
   `gh workflow run ios.yml -f configuration=Release`
   Its `launch` job opens a Release build and the App Clip on iPhone and iPad simulators, plays taps and fails on a crash. A pull
   request that changes `app.json`, the package files or the App Clip runs that job alone.
2. Plug the iPhone in by USB, unlock it, and tap **Trust** if asked.
3. WSL terminal 1, in the repo, leave it running (connects xtool to the phone through Apple Devices):
   ```
   sudo sh scripts/usbmux-relay/relay.sh
   ```
4. WSL terminal 2, in the repo:
   ```
   xtool devices                        # your iPhone should be listed
   rm -f Pool.ipa && gh run download -n Pool-Release-ipa -R Tec94/mobile-pool-game
   xtool install Pool.ipa               # about 10 min
   ```
5. Tap Runout on the phone. (`xtool launch` can't find it: xtool re-signs the app under its own bundle ID.)
   If iOS says "Untrusted Developer": Settings > General > VPN & Device Management > your Apple ID > Trust.

### Fast loop for code changes (Debug build)

Rebuilding the app for every change is slow. Build once with **Debug** instead of Release and install it the same
way. That app is a dev client: on Windows run `npm start` in this folder, keep the phone on the same Wi-Fi, open Runout on
the phone and pick your PC's server. JS and TS changes then reload live. Only rebuild when a native package changes.

### Signing

xtool signs with a development certificate from your paid account, so the install lasts as long as the profile (a
year) instead of the 7 days a free Apple ID gets. TestFlight and App Store builds use EAS instead (next section).

GitHub minutes: macOS builds are free on a public repo. On a private repo the free 2,000 minutes count 10x on macOS,
so about 200 macOS minutes, roughly 8 to 12 builds a month.

## Android

GitHub > Actions > **Android build** builds `Runout.apk` (arm64 phones and x86_64 emulators) and launches it on an
emulator: the `android-smoke` artifact has the screenshots and logcat. It runs on a pull request that changes the
workflow, `app.json` or the package files, and from Run workflow once it is on the default branch.

1. Download the **Runout-android-apk** artifact from the run, or `gh run download -n Runout-android-apk -R Tec94/mobile-pool-game`.
2. Start an emulator in Android Studio (Device Manager, an x86_64 image) and drag `Runout.apk` onto its window, or
   `adb install -r Runout.apk`.

The APK is signed with the debug keystore: a test build, not the one for the Play Store. The Play Store AAB (arm64
phones, and x86_64 for Chromebooks and the machines Google tests on) comes from EAS: `npx eas-cli@latest build -p android --profile production`, then upload it in Play Console.

## Desktop app (Windows and Linux)

`desktop/` is an Electron window around the live web game (runout.win/play), so it needs the internet and is never out
of date. Run it with `cd desktop && npm ci && npx electron .`; F11 or Alt+Enter is full screen. `npm run pack` there
builds `desktop/dist/`, and GitHub > Actions > **Desktop build** builds **Runout-windows** (the zip for itch.io) and
**Runout-linux**. The build is not signed, so Windows shows a SmartScreen warning at the first start: More info > Run
anyway. On Linux, after unzipping: `chmod +x Runout chrome_crashpad_handler`, and on Ubuntu 24.04 or newer also
`sudo chown root chrome-sandbox && sudo chmod 4755 chrome-sandbox`, or it stops at the start.

## Release to TestFlight and the App Store (EAS)

EAS (Expo's build service, free plan: 15 iOS builds a month) builds on Expo's Macs, makes and stores the distribution
certificate and provisioning profile, and uploads to App Store Connect. It runs from Windows, no Mac needed.

One time, in PowerShell in the repo:
```
npx eas-cli@latest login            # free account at expo.dev
npx eas-cli@latest init             # links the project; commit the projectId it adds to app.json
```

Each release:
```
npx eas-cli@latest build -p ios --profile production --auto-submit
```
The first run asks for your Apple ID and 2FA code, then offers to create the App ID, distribution certificate and
provisioning profile, and the App Store Connect app if it doesn't exist: say yes to each. The build number goes up by
itself (`eas.json`). The build reaches TestFlight about 10 to 30 min after the upload. Bump `version` in `app.json`
for each new App Store version.

Without a computer at hand, GitHub starts the same build (`.github/workflows/testflight.yml`). Push the commit to a branch
named for its version: `git push origin origin/dev:refs/heads/testflight-1.5.2`. It refuses a commit that has not passed
the `launch` job of the iOS build workflow, which wins a match, opens each case and opens the App Clip on a simulator.

Store answers: no encryption beyond Apple's (`usesNonExemptEncryption: false`). Data collected for online play,
sign-in and purchases: [store/privacy-answers.md](store/privacy-answers.md) (privacy policy: [PRIVACY.md](PRIVACY.md)).
