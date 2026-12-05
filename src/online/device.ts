// The Online screen's device side: src/online/profile.ts and age.ts given the real files, fetch, account id and store.
import { Platform } from 'react-native';
import { BASE, cloud } from '../account/device';
import { MOVED } from '../account/signin';
import { loadJson, saveJson } from '../progress/save';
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
