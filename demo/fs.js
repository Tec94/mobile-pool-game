// expo-file-system for /play: each file is the localStorage key runout:<name>, so progress, settings and account.json
// survive a reload. Storage blocked (private mode, a site-data policy): the files live in memory for this visit and the
// game still plays. A full storage throws on the write, so saveJson returns false as it does for a full disk.
const k = n => 'runout:' + n, mem = new Map();
const store = (() => {
  try { const s = globalThis.localStorage; s.setItem(k('.probe'), '1'); s.removeItem(k('.probe')); return s; } catch { return null; }
})();
// /play open in two tabs: once the other one saved, this tab's copy in memory is old, so it writes nothing more (its saves
// return false) and never puts back an old account id or progress. src/account/device.ts reloads it at the next menu.
let stale = false;
if (store) globalThis.addEventListener?.('storage', e => { if (e.key === null || e.key.startsWith('runout:')) stale = true; });
const own = () => { if (stale) throw new Error('another tab saved: this one reloads'); };
const get = n => (store ? store.getItem(k(n)) : mem.get(n) ?? null);
const set = (n, t) => { own(); return store ? store.setItem(k(n), t) : mem.set(n, t); };
const drop = n => { own(); return store ? store.removeItem(k(n)) : mem.delete(n); };
// Ask once that the browser not clear the saves under storage pressure; a refusal changes nothing.
if (store) globalThis.navigator?.storage?.persist?.().catch(() => {});

export const Paths = { document: 'doc', bundle: null }; // no bundle: src/clip.ts says this is not the App Clip
export class File {
  constructor(_dir, name) { this.name = name; }
  get exists() { return get(this.name) != null; }
  textSync() { const t = get(this.name); if (t == null) throw new Error('no file ' + this.name); return t; }
  writeSync(s) { set(this.name, s); }
  moveSync(to) { set(to.name, this.textSync()); drop(this.name); }
  delete() { drop(this.name); }
}
