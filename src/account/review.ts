// The store's rating sheet (expo-store-review): asked at most once a content release (news.ts release: 1.4.1 and 1.4.2
// ask no more than 1.4.0 did), in the iOS and Android apps, at the end of a won match once 3 matches are finished. The
// results card is the pause, and no purchase is open there (the paywall is a screen of its own). Kept in review.json,
// per device and never synced (account.ts FILES). The device modules load only in rated() and rate(), so the tests
// never load them and the web never runs them. The sheet comes 2 s after the win, so the player sees the result card first.
import { release } from './news.ts';

// n = finished matches; asked = the app version it asked in; rated = the release in which the player tapped a Rate link
// (we can't see a review, only that tap: no sheet for that release then).
export interface Review { n: number; asked: string; rated: string }
export const ASK_AT = 3;
export function readReview(t: string | null | undefined): Review {
  let o: any = null; try { o = JSON.parse(t ?? 'null'); } catch {}
  const str = (v: unknown) => typeof v === 'string' ? v : '';
  return { n: Number.isInteger(o?.n) && o.n >= 0 ? o.n : 0, asked: str(o?.asked), rated: str(o?.rated) };
}
export const asks = (r: Review, won: boolean, version: string, os: string) => (os === 'ios' || os === 'android') && won && r.n >= ASK_AT && !!version && release(r.asked) !== release(version) && r.rated !== release(version);
// A finished match: the file to save (one more match) and whether to ask. The version is marked later, with the sheet (rated).
export function counted(was: Review, won: boolean, version: string, os: string) {
  const save = { ...was, n: was.n + 1 };
  return { save, ask: asks(save, won, version, os) };
}

// The last finished match as rated() saw it: the count, and whether the sheet was asked for (feedback.ts nudges: never on that match).
export const last = { n: 0, asked: false };
// A match against the AI is finished: count it, and ask when asks() says so and the count is saved. The release
// is marked 2 s later, as the sheet is asked for (not marked = no sheet, else it could ask again), so an app that stops in
// between asks at the next win. The sheet only where the store says it can show; any failure is swallowed.
export function rated(won: boolean, os: string) {
  last.asked = false;
  if (os !== 'ios' && os !== 'android') return;
  try {
    const { loadJson, saveJson } = require('../progress/save') as typeof import('../progress/save');
    const version: string = require('../../app.json').expo.version ?? '', was = readReview(loadJson('review')); // the version in the bundle's app.json
    const { save, ask } = counted(was, won, version, os);
    if (!saveJson('review', save, false)) return;
    last.n = save.n; last.asked = ask;
    if (!ask) return;
    const S = require('expo-store-review') as typeof import('expo-store-review');
    setTimeout(() => saveJson('review', { ...readReview(loadJson('review')), asked: version }, false) && S.isAvailableAsync().then(ok => { if (ok) return S.requestReview(); }).catch(() => {}), 2000);
  } catch {}
}

// The store's own write-review page, a lasting link the stores allow (never the sheet, which a tap must not call; no
// reward ever). A tap marks the release as rated, so the sheet doesn't ask again for it. The apps only.
export const STORE: Partial<Record<string, string>> = { ios: 'https://apps.apple.com/app/id6833853680?action=write-review', android: 'https://play.google.com/store/apps/details?id=com.tec94.pool' };
export function rate(os: string) {
  const url = STORE[os]; if (!url) return;
  (require('react-native') as typeof import('react-native')).Linking.openURL(url).then(() => { // marked once the store opened
    const { loadJson, saveJson } = require('../progress/save') as typeof import('../progress/save');
    saveJson('review', { ...readReview(loadJson('review')), rated: release(require('../../app.json').expo.version ?? '') }, false);
  }).catch(() => {});
}
