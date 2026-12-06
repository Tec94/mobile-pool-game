// RevenueCat's public SDK keys, one per platform (dashboard: Project settings > API keys). Public keys, so fine in the repo.
// An empty key = purchases off on that platform and, in the iOS and Android apps, the whole game open, as before the unlock:
// dev and main ship as they are until the keys are set. On the web an empty key keeps the free slice locked (unlock.ts). Set the iOS key only with FIRST_FREE_BUILD (src/account/unlock.ts), or no buyer of the
// paid app keeps it (unlock.test.mjs fails then).
export const KEYS = { ios: 'appl_socBUuiVrOzVduOedZXRUJSjxXc', android: 'goog_mqMtSqJpQDVUwNjwlJYPlkkkIfp', web: 'rcb_aVHrdUdaIYQjKuiQLvejALLBEjQQ' };
// Google sign-in's web OAuth client id (Google Cloud console > Credentials), public like the keys above. Empty hides the
// Google button. The apps have no Google button yet (src/account/device.ts GOOGLE_ON). The worker's GOOGLE_AUD must list it
// (site/wrangler.jsonc).
export const GOOGLE = { web: '78803368148-c6v9n0il9cq60633elcs3g827772jlrq.apps.googleusercontent.com' };
