This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npm run typecheck           # tsc --noEmit
npm test                    # every src/**/*.test.mjs and site/test/*.test.mjs (node --test); needs `npm ci --prefix site` too (esbuild bundles the Worker)
npm run test:calib          # the slow AI calibration tier (src/**/*.calib.mjs); run it before pushing an AI change
npm run frames              # draws every picture once: the drawing code's only check
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npm run typecheck && npm test && npm run frames` (CI also runs the calibration tier, split over three runners) before declaring any task done. There is no linter.

In a cloud session `npx expo install` fails (api.expo.dev is blocked): use `npm install <pkg>@<version from node_modules/expo/bundledNativeModules.json>`.

## Navigation

No Expo Router: `Root` in `App.tsx` routes by one state (`route`, its rules in `src/route.ts`), and `src/ui/Menus.tsx` picks the menu page. Logic lives in pure modules under `src/` with node tests beside them; `App.tsx` (Root) and `src/game/` (the table screen and its hooks) wire them to React.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Integrity rules (hidden-downgrade prevention)

- Never weaken, skip or delete an assertion to make a test pass. Change one only when the behaviour it checks is meant to change, and say so.
- Fix a bug test first: write the regression test, see it fail, then fix.
- `docs/bug-ledger.md` maps each old fix to the test that guards it. Read its row before you delete or move code, and add the hash of a new fix.
- Never swallow a failed save, or report success without checking the result: return `false` and let the caller keep the old state (see `src/progress/save.ts`). Settings are the one exception: a lost setting is not progress, so `saveSettings`' result may be ignored.
- Never turn a fast path off for good on one transient error: retry, and give up only after repeated failures (see `src/shot/pacer.ts`).
- No exports for features that nothing calls: wire the feature or remove the code and leave a one-line note.
- Gate dev-only tools and logs behind `__DEV__`.
- Report the real pass and fail counts of `npm run typecheck`, `npm test` and `npm run frames`, not a summary.
