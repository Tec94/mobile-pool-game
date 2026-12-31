// The JSON save files over any file API: expo-file-system in save.ts, a fake in jsonfile.test.mjs. A save writes a new file
// and moves it into place, and the last good file stays as a backup that loads when the main one is damaged or missing.
export interface FileLike { readonly exists: boolean; textSync(): string; writeSync(s: string): void; moveSync(to: any, o: { overwrite: boolean }): void; delete(): void } // any: expo's File moves only onto its own class

export function jsonFiles(file: (name: string) => FileLike, warn = (_: string, __: unknown) => {}) {
  // A file is good when it holds a JSON object (or a list, for a save that is a list): null, the wrong kind or a damaged
  // file falls to the next one.
  const good = (name: string, list = false) => {
    try { const t = file(name).textSync(), o = JSON.parse(t); return o && typeof o === 'object' && Array.isArray(o) === list ? t : null; } catch { return null; }
  };
  const names = (base: string) => [`${base}.new.json`, `${base}.json`, `${base}.bak.json`];
  let stale = () => {};
  return {
    // A good new file is the newest complete save: a crash after its write and before its move leaves it there.
    // undefined = files are there but none is good, so the caller must not save over them unasked.
    loadJson(base: string, list = false) {
      for (const n of names(base)) { const t = good(n, list); if (t) return t; }
      return names(base).some(n => { try { return file(n).exists; } catch { return false; } }) ? undefined : null;
    },
    // Sync, like saveSettings: two quick saves cannot land out of order. A failed save keeps the last good file.
    // mark: the cloud copy is stale (src/account/sync.ts listens), marked before the write, so an app killed between the two
    // costs one push, never a change the cloud copy misses. The account and the settings are per device; a pull's own writes
    // (mark false) are the cloud copy already.
    saveJson(base: string, o: object, mark = base !== 'account' && base !== 'settings') {
      if (mark) stale();
      const place = () => {
        const main = file(`${base}.json`);
        if (good(`${base}.json`, Array.isArray(o))) main.moveSync(file(`${base}.bak.json`), { overwrite: true });
        // A damaged main file (Start again, or any save once the backup loaded) is kept for recovery by hand or by support;
        // loadJson never reads it.
        else if (main.exists) main.moveSync(file(`${base}.damaged.json`), { overwrite: true });
        file(`${base}.new.json`).moveSync(file(`${base}.json`), { overwrite: true });
      };
      let wrote = false;
      try {
        if (good(`${base}.new.json`, Array.isArray(o))) place(); // the app died in the save before this one: that save loaded, so a failure below must not lose it
        wrote = true;
        file(`${base}.new.json`).writeSync(JSON.stringify(o));
        place();
        return true;
      } catch (e) {
        try { if (wrote) file(`${base}.new.json`).delete(); } catch {} // a save that failed must not load as the newest at the next launch: it was not paid
        warn(`${base} not saved`, e); return false;
      }
    },
    // The file and its backups gone (a linked save that has none of it). false = one could not be deleted.
    dropJson(base: string) {
      try { for (const n of names(base)) { const f = file(n); if (f.exists) f.delete(); } return true; } catch { return false; }
    },
    onStale: (f: () => void) => { stale = f; },
  };
}
