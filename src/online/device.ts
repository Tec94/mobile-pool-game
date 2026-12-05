// The Online screen's device side: src/online/profile.ts and age.ts given the real files, fetch, account id and store.
import { Platform } from 'react-native';
import { BASE, cloud } from '../account/device';
import { MOVED } from '../account/signin';
import { loadJson, saveJson } from '../progress/save';
import { profile } from '../progress';
import { featCount } from '../progress/profile';
import { board, type Clear, pend, readPending, report, sendAll, week } from './boards';
import { dayKey } from '../daily/daily';
import { type Board, TERMS, type View } from './protocol';
import { type Band, readBand } from './age';
import { type Act, friends } from './friends';
import { type Api, join as call, type Local, readLocal } from './profile';

export const loadLocal = () => readLocal(JSON.parse(loadJson('online') ?? 'null'));
// Per device and not progress (mark false: never synced): a failed save only asks the terms or the age again next time.
export const saveLocal = (l: Local) => saveJson('online', l, false);
// expo-age-range is loaded only here, when the age step runs: a missing or broken native module (the App Clip links it
// too) is an unknown band, so the birth year is asked, and never a crash at launch.
export async function storeBand(): Promise<Band> {
  try {
    const { requestAgeSignalsAccessAsync: access, requestAgeRangeAsync: range } = require('expo-age-range') as typeof import('expo-age-range');
    return await readBand(Platform.OS, Platform.Version, { access, range });
  } catch { return 'unknown'; }
}
// called through a wrapper: the browser's fetch throws "Illegal invocation" with another this
const api: Api = { fetch: (url, init) => fetch(url, init), base: BASE };
export const join = async (local: Local, name?: string) => {
  const r = await call(api, cloud.account().id, local, name);
  if (r === MOVED) cloud.merged(); // the id was dropped at a sign-in: Online and Account then ask to sign in
  return r;
};
export const friendsCall = (act?: Act) => friends(api, cloud.account().id, act);
export const boardCall = (b: Board, view: View, n: number, last?: true) => board(api, cloud.account().id, b, view, n, last);
export const weekCall = () => week(api, cloud.account().id);
// Sent only once the player has set up online on this device, and never awaited.
const online = () => loadLocal().terms === TERMS;
// The clears not yet answered (boards.ts Pending), kept like online.json: per device, never synced. A clear that cannot
// be saved is sent once, as it is.
const loadPending = () => readPending(JSON.parse(loadJson('boards') ?? 'null'));
let line = Promise.resolve();
// Sends the pending clears (boards.ts sendAll): at launch (App.tsx), after a clear, and when the Boards screen opens.
// A push is owed while the save syncs and has changed since the last one (src/account/sync.ts).
export const sendClears = () => {
  line = line.then(() => { const a = cloud.account(); return sendAll(api, a.id, dayKey(new Date()), a.sync && a.dirty, loadPending, p => { saveJson('boards', p, false); }); }).catch(() => {});
};
// A Daily or scenario clear, or a weekly visit with its score (App.tsx): kept until the server answers it, so no
// connection only puts it off.
export const scoreCall = (s: Clear, pts?: number) => {
  if (!online()) return;
  if (saveJson('boards', pend(loadPending(), s, pts), false)) sendClears(); else report(api, cloud.account().id, s);
};
// The AI cups won (a gold is the title, src/tournament/bracket.ts medalOf) and the Unbeaten streak, as this save has them:
// the feat's count, since the game keeps no streak past the feat's 5. Sent each time the Boards screen opens, so a lost one is not kept.
export const reportSelf = () => { const p = profile(); if (online()) report(api, cloud.account().id, { cups: p.trophies.filter(m => m === 3).length, unbeaten: featCount(p, 'unbeaten') }); };
