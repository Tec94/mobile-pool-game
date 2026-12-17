// The store's rating sheet (expo-store-review): asked at most once an app version, in the iOS and Android apps, at the
// end of a won match once 3 matches are finished. The results card is the pause, and no purchase is open there (the
// paywall is a screen of its own). Kept in review.json, per device and never synced (account.ts FILES).
// The device modules load only in rated(), so the tests never load them and the web never runs them. The sheet comes 2 s
// after the win, so the player sees the result card first.
export interface Review { n: number; asked: string } // n = finished matches; asked = the app version it asked in
export const ASK_AT = 3;
export function readReview(t: string | null | undefined): Review {
  let o: any = null; try { o = JSON.parse(t ?? 'null'); } catch {}
  return { n: Number.isInteger(o?.n) && o.n >= 0 ? o.n : 0, asked: typeof o?.asked === 'string' ? o.asked : '' };
}
export const asks = (r: Review, won: boolean, version: string, os: string) => (os === 'ios' || os === 'android') && won && r.n >= ASK_AT && !!version && r.asked !== version;
// A finished match: the file to save (one more match, and the version when it asks) and whether to ask.
export function counted(was: Review, won: boolean, version: string, os: string) {
  const r = { ...was, n: was.n + 1 }, ask = asks(r, won, version, os);
  return { save: ask ? { ...r, asked: version } : r, ask };
}

// The last finished match as rated() saw it: the count, and whether the sheet was asked for (feedback.ts nudges: never on that match).
export const last = { n: 0, asked: false };
// A match against the AI is finished: count it, and ask when asks() says so and the count is saved (else it could ask
// again). The sheet only where the store says it can show; any failure is swallowed.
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
    setTimeout(() => S.isAvailableAsync().then(ok => { if (ok) return S.requestReview(); }).catch(() => {}), 2000);
  } catch {}
}
