// A phone for the tests: the app's own save path (expo-file-system faked) on files in a Map, where one file call can fail or
// the app can die at it. Import before src/progress.ts and the like, which import without extensions, as the app does.
import { registerHooks } from 'node:module';
export const disk = new Map();
const w = { calls: 0, at: 0, how: '', dead: false };
globalThis.__DEV__ = false;
// One write, move or delete. fail: it throws and changes nothing. kill: the app dies there, so no later call lands.
globalThis.__phone = { disk, call(go) { if (w.dead) throw Error('dead'); if (++w.calls === w.at) { w.dead = w.how === 'kill'; throw Error(w.how); } go(); } };
export const trouble = (at = 0, how = '') => Object.assign(w, { calls: 0, at, how, dead: false });
export const calls = () => w.calls;
const fake = `const { disk: d, call } = globalThis.__phone; export const Paths = { document: '' };
  export class File { constructor(_, n) { this.n = n } get exists() { return d.has(this.n) } textSync() { if (!d.has(this.n)) throw Error('none'); return d.get(this.n) }
    writeSync(t) { call(() => d.set(this.n, t)) } delete() { call(() => d.delete(this.n)) } moveSync(to) { call(() => { d.set(to.n, this.textSync()); d.delete(this.n) }) } }`;
registerHooks({ resolve: (s, c, next) => (s === 'expo-file-system' ? { url: `data:text/javascript,${encodeURIComponent(fake)}`, shortCircuit: true } : next(/^\.\.?\//.test(s) && !/\.(ts|mjs|js)\b/.test(s) ? `${s}.ts` : s, c)) });
