// The cloud save on this device: src/account/sync.ts given the real files, fetch, random bytes and timers.
import { Platform } from 'react-native';
import { getRandomBytes } from 'expo-crypto';
import { dropJson, loadJson, onStale, saveJson } from '../progress/save';
import { reloadProfile } from '../progress';
import { syncer } from './sync';

export const cloud = syncer({
  load: loadJson, save: saveJson, drop: dropJson, random: getRandomBytes, reload: reloadProfile,
  // called through d, so each is wrapped: the browser's fetch and timers throw "Illegal invocation" with another this
  fetch: (url, init) => fetch(url, init), after: (f, ms) => setTimeout(f, ms), cancel: t => clearTimeout(t),
  base: Platform.OS === 'web' ? '' : 'https://runout.win', // the web app is served by the same Worker
});
onStale(cloud.stale);
