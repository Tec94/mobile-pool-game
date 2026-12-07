// The profile on the phone: one JSON file in the app's documents, like the settings, but progress is precious. The
// files save as src/progress/jsonfile.ts says: a new file moved into place, the last good one kept. The Daily Table saves the same way.
import { File, Paths } from 'expo-file-system';
import { readProfile, type Profile } from './profile.ts';
import { jsonFiles } from './jsonfile.ts';
import { readStash, type Stash } from './stash.ts';

export const { loadJson, saveJson, dropJson, onStale } = jsonFiles(name => new File(Paths.document, name), (m, e) => { if (__DEV__) console.warn(m, e); });
// damaged = there are files but none can be read: a new profile, but saving over them waits for the player (progress.ts).
export function loadProfile() { const t = loadJson('profile'); return { data: readProfile(t ?? null), damaged: t === undefined }; }
export const saveProfile = (p: Profile) => saveJson('profile', p);
export function loadStash() { const t = loadJson('stash'); return { data: readStash(t ?? null), damaged: t === undefined, none: t === null }; }
export const saveStash = (s: Stash) => saveJson('stash', s);
