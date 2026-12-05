// The Online screen's device side: src/online/profile.ts and age.ts given the real files, fetch, account id and store.
import { Platform } from 'react-native';
import { BASE, cloud } from '../account/device';
import { loadJson, saveJson } from '../progress/save';
import { profile } from '../progress';
import { featCount } from '../progress/profile';
import { type Board, board, report, type Score, type View } from './boards';
import { TERMS } from './protocol';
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
export const join = (local: Local, name?: string) => call(api, cloud.account().id, local, name);
export const friendsCall = (act?: Act) => friends(api, cloud.account().id, act);
export const boardCall = (b: Board, view: View) => board(api, cloud.account().id, b, view);
// A clear (App.tsx) or the self-reported counts (the Boards screen), sent only once the player has set up online on
// this device; never awaited, and a lost one is not tried again: the player can clear the table again.
export const scoreCall = (s: Score) => { if (loadLocal().terms === TERMS) report(api, cloud.account().id, s); };
// The AI cups won (a gold is the title, src/tournament/bracket.ts medalOf) and the Unbeaten streak, as this save has them:
// the feat's count, since the game keeps no streak past the feat's 5.
export const reportSelf = () => { const p = profile(); scoreCall({ cups: p.trophies.filter(m => m === 3).length, unbeaten: featCount(p, 'unbeaten') }); };
