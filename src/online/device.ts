// The Online screen's device side: src/online/profile.ts and age.ts given the real files, fetch, account id and store.
import { Platform } from 'react-native';
import { requestAgeRangeAsync, requestAgeSignalsAccessAsync } from 'expo-age-range';
import { BASE, cloud } from '../account/device';
import { loadJson, saveJson } from '../progress/save';
import { readBand } from './age';
import { join as call, type Local, readLocal } from './profile';

export const loadLocal = () => readLocal(JSON.parse(loadJson('online') ?? 'null'));
// Per device and not progress (mark false: never synced): a failed save only asks the terms or the age again next time.
export const saveLocal = (l: Local) => saveJson('online', l, false);
export const storeBand = () => readBand(Platform.OS, Platform.Version, { access: requestAgeSignalsAccessAsync, range: requestAgeRangeAsync });
// called through a wrapper: the browser's fetch throws "Illegal invocation" with another this
export const join = (local: Local, name?: string) => call({ fetch: (url, init) => fetch(url, init), base: BASE }, cloud.account().id, local, name);
