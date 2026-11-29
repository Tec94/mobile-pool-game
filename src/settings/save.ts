// Settings on the phone: settings.json in the app's documents, read once at launch, saved as the profile is
// (src/progress/save.ts): a new file moved into place, the last good one kept as settings.bak.json.
// Settings are not precious: a damaged file (and backup) loads the defaults, and the player's next change saves over it.
import { loadJson, saveJson } from '../progress/save.ts';
import { readSettings, type Settings } from './settings.ts';

export const loadSettings = (): Settings => readSettings(loadJson('settings') ?? null);
// Sync: two quick changes cannot land out of order. false = not saved (a warning in dev); the game goes on.
export const saveSettings = (s: Settings) => saveJson('settings', s);
