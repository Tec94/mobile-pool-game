// Run: npm test
import assert from 'node:assert';
import { callsAt, DEFAULTS, readSettings } from './settings.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

eq(readSettings(null), DEFAULTS, 'no save: the defaults'); eq(readSettings('{oops'), DEFAULTS, 'a damaged save: the defaults');
eq(readSettings('[1,2]').race, 1, 'an array is no save'); eq(readSettings('"x"'), DEFAULTS, 'a string is no save');
readSettings(null).names[0] = 'x'; eq(DEFAULTS.names[0], 'Player 1', 'the defaults are not shared');
ok('a missing or damaged save loads the defaults');

const all = { callAll: false, callUp: false, cloth: 1, menus: 1, orient: 2, names: ['Jack', 'Sam'], game: 9, race: 5, tier: 6, aiGame: 9, aiRace: 3, mood: 'tough', zones: false, bank: 2, tour: { cup: 2, size: 4, best: 5, game: 9, callAll: false, bank: 1 }, table: 4, taps: 0, mute: true, v: 3 };
eq(readSettings(JSON.stringify(all)), all, 'every value round trips');
eq(readSettings(JSON.stringify({ callAll: true })), { ...DEFAULTS, callAll: true, callUp: false }, 'an older save keeps what it has');
ok('a good save loads as saved');

const bad = readSettings(JSON.stringify({ callAll: 'no', cloth: 7, menus: 2, orient: 1.5, names: ['  ', 42], game: 10, race: 2, tier: 8, aiGame: '9', aiRace: 4, mood: 'angry', zones: 'no', bank: 3, tour: { cup: 9, size: 6, best: 2, game: 10, callAll: 1, bank: 3 }, table: 11, taps: 2.5, mute: 'yes', extra: 1 }));
eq(bad, DEFAULTS, 'out of range and wrong types take their defaults; unknown keys are dropped');
eq(readSettings(JSON.stringify({ names: ['  Jack  ', 'A very long name indeed'] })).names, ['Jack', 'A very long na'], 'names are trimmed and cut to 14');
ok('bad values take their defaults');

{ // the calls of a new player
  const calls = (s, level) => { const { callAll, callUp } = callsAt(s, level); return [callAll, callUp]; }, fresh = readSettings(null), picked = { ...fresh, callUp: false };
  eq([calls(fresh, 1), calls(fresh, 4), calls(fresh, 5)], [[false, true], [false, true], [true, false]], 'only the 8 until level 5, then every shot');
  eq([calls(picked, 5), calls(readSettings(JSON.stringify(callsAt(fresh, 4))), 9)], [[false, false], [true, false]], 'a rule the player picked stays at every level; a save does not lose that none was picked');
  ok('a new player calls only the 8 until level 5');
}
eq(readSettings(JSON.stringify({ tier: -1 })).tier, 0, 'no tier below Rookie'); eq(readSettings(JSON.stringify({ tier: 2.5 })).tier, 0, 'a tier is a whole number');
eq(readSettings(JSON.stringify({ tier: 6 })).tier, 7, 'a save from before the Masters: tier 6 was the Rival, and still is');
eq(readSettings(JSON.stringify({ tier: 5 })).tier, 5, 'and Legend is Legend');
eq(readSettings(JSON.stringify({ tier: 6, v: 2 })).tier, 6, 'a new save: tier 6 is the Masters'); eq(readSettings(JSON.stringify({ tier: 7, v: 2 })).tier, 7, 'and 7 the Rival');
eq(readSettings(JSON.stringify({ tier: 6, v: 3 })).tier, 6, 'a newer save: tier 6 is still the Masters');
ok('the quick match setup loads in range');
eq(readSettings(JSON.stringify({ menus: '1' })).menus, 0, 'menus is the number 0 or 1'); eq(readSettings(JSON.stringify({ orient: 1 })).menus, 0, 'a save from before menus: landscape menus, its match setting kept');
ok('menus load landscape unless saved as portrait');
eq([readSettings(null).bank, readSettings(JSON.stringify({ bank: 1 })).bank, readSettings(JSON.stringify({ bank: '1' })).bank], [0, 1, 0], 'bank shots: off by default, 0 to 2');
ok('bank shots load in range');

{ // the settings on the phone: saved as the profile is (src/progress/save.ts), so a write that fails or is cut off
  // leaves the last good file (expo-file-system faked as in progress.test.mjs)
  const disk = new Map(); globalThis.__DEV__ = false; globalThis.__disk = disk;
  const fake = `export const Paths = { document: '' }; const d = globalThis.__disk;
    export class File { constructor(_, n) { this.n = n } get exists() { return d.has(this.n) } textSync() { if (!d.has(this.n)) throw Error('none'); return d.get(this.n) }
      writeSync(t) { if (globalThis.__fail === this.n) throw Error('disk full'); d.set(this.n, t) } delete() { d.delete(this.n) } moveSync(to) { d.set(to.n, this.textSync()); d.delete(this.n) } }`;
  const { registerHooks } = await import('node:module');
  registerHooks({ resolve: (s, c, next) => (s === 'expo-file-system' ? { url: `data:text/javascript,${encodeURIComponent(fake)}`, shortCircuit: true } : next(s, c)) });
  const { loadSettings, saveSettings } = await import('./save.ts');
  eq(loadSettings(), DEFAULTS, 'no file: the defaults');
  disk.set('settings.json', JSON.stringify({ race: 5 })); eq(loadSettings().race, 5, 'a settings.json saved before this change still loads');
  eq(saveSettings({ ...DEFAULTS, race: 3 }), true, 'a save says it saved');
  eq([readSettings(disk.get('settings.json')).race, readSettings(disk.get('settings.bak.json')).race, disk.has('settings.new.json')], [3, 5, false], 'the last good file is the backup');
  disk.set('settings.json', '{"race":'); eq(loadSettings().race, 5, 'a damaged file: the backup loads');
  disk.set('settings.bak.json', '{oops'); eq(loadSettings(), DEFAULTS, 'both damaged: the defaults (settings are not precious)');
  disk.set('settings.json', JSON.stringify({ race: 3 })); globalThis.__fail = 'settings.new.json';
  eq([saveSettings({ ...DEFAULTS, race: 5 }), loadSettings().race], [false, 3], 'a save that fails says so and keeps the last good file');
  globalThis.__fail = undefined;
  ok('settings are saved with a backup and load from it');
}
eq([readSettings(null).table, readSettings(null).taps, readSettings(null).mute], [6, 6, false], 'sound: 40% under full volume, not muted, by default');
const vols = o => { const r = readSettings(JSON.stringify(o)); return [r.table, r.taps]; };
eq(vols({ table: 10, taps: 10 }), [6, 6], 'a save from before 3 still at the old default 10/10 moves to the new default');
eq(vols({ table: 10, taps: 10, v: 2 }), [6, 6], 'and so does a version 2 save');
eq(vols({ table: 10, taps: 7, v: 2 }), [10, 7], 'a volume the player set stays');
eq(vols({ table: 3, taps: 10 }), [3, 10], 'even when only one of them moved');
eq(vols({ table: 10, taps: 10, v: 3 }), [10, 10], 'a version 3 save at 10/10 is the player’s own pick');
eq(vols({ table: 12, taps: 'x', v: 3 }), [6, 6], 'a bad volume takes the new default');
ok('sound settings load in range');
