// The cloud save on this device: src/account/sync.ts given the real files, fetch, random bytes and timers.
import { Platform } from 'react-native';
import { getRandomBytes } from 'expo-crypto';
import { dropJson, loadJson, onStale, saveJson } from '../progress/save';
import { reloadProfile } from '../progress';
import { syncer } from './sync';

export const cloud = syncer({
  load: loadJson, save: saveJson, drop: dropJson, fetch, random: getRandomBytes, reload: reloadProfile, after: setTimeout, cancel: clearTimeout,
  base: Platform.OS === 'web' ? '' : 'https://runout.win', // the web app is served by the same Worker
});
onStale(cloud.stale);
