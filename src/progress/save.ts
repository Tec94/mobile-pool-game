// The profile on the phone: one JSON file in the app's documents, like the settings, but progress is precious. A save
// writes a new file and moves it into place, and the last good file stays as a backup that loads when the main one
// is damaged or missing. The Daily Table saves the same way.
import { File, Paths } from 'expo-file-system';
import { readProfile, type Profile } from './profile.ts';

const file = (name: string) => new File(Paths.document, name);
// A file is good when it holds a JSON object (or a list, for a save that is a list): null, the wrong kind or a damaged
// file falls to the next one.
const good = (name: string, list = false) => {
  try { const t = file(name).textSync(), o = JSON.parse(t); return o && typeof o === 'object' && Array.isArray(o) === list ? t : null; } catch { return null; }
};
// A good new file is the newest complete save: a crash after its write and before its move leaves it there.
// undefined = files are there but none is good, so the caller must not save over them unasked.
export function loadJson(base: string, list = false) {
  const names = [`${base}.new.json`, `${base}.json`, `${base}.bak.json`];
  for (const n of names) { const t = good(n, list); if (t) return t; }
  return names.some(n => { try { return file(n).exists; } catch { return false; } }) ? undefined : null;
}
// A saved change of progress makes the cloud copy stale (src/account/sync.ts listens). The account and the settings are
// per device, and a pull's own writes (mark false) are the cloud copy already.
let stale = () => {};
export const onStale = (f: () => void) => { stale = f; };
// Sync, like saveSettings: two quick saves cannot land out of order. A failed save keeps the last good file.
export function saveJson(base: string, o: object, mark = base !== 'account' && base !== 'settings') {
  try {
    file(`${base}.new.json`).writeSync(JSON.stringify(o));
    if (good(`${base}.json`, Array.isArray(o))) file(`${base}.json`).moveSync(file(`${base}.bak.json`), { overwrite: true });
    file(`${base}.new.json`).moveSync(file(`${base}.json`), { overwrite: true });
    if (mark) stale();
    return true;
  } catch (e) {
    try { file(`${base}.new.json`).delete(); } catch {} // a save that failed must not load as the newest at the next launch: it was not paid
    if (__DEV__) console.warn(`${base} not saved`, e); return false;
  }
}
// damaged = there are files but none can be read: a new profile, but saving over them waits for the player (progress.ts).
export function loadProfile() { const t = loadJson('profile'); return { data: readProfile(t ?? null), damaged: t === undefined }; }
export const saveProfile = (p: Profile) => saveJson('profile', p);
