import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// The web demo (scripts/demo-web.mjs) swaps some files for its own. A name the game imports from a swapped file but
// the swap does not export is undefined in the demo, which no build step sees.
const read = f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const names = src => [...src.matchAll(/^export (?:default |async )?(?:const|let|var|function\*?|class|enum) (\w+)|^export \{([^}]*)\}/gm)]
  .flatMap(m => m[1] ? [m[1]] : m[2].split(',').map(n => n.trim().split(/\s+as\s+/).pop()).filter(Boolean)).sort();
// /play is the whole game: no game file is swapped, and the page's files say it is not the App Clip (src/clip.ts reads
// Paths.bundle), so the quick match opens through the free slice (Rookie, Regular), not at the Clip's opponent.
test('the web build swaps no game file and is not the App Clip', async () => {
  assert.doesNotMatch(read('demo/metro.config.js'), /'src\/[^']+': '/);
  assert.match(read('src/clip.ts'), /Paths\.bundle/);
  globalThis.localStorage = shelf();
  const { Paths } = await import('../../demo/fs.js?clip');
  assert.equal(Paths.bundle, null);
  const { DEFAULTS } = await import('../../src/settings/settings.ts'), { FREE_TIERS } = await import('../../src/account/unlock.ts');
  assert.ok(DEFAULTS.tier < FREE_TIERS, 'a first visit plays a free opponent');
  delete globalThis.localStorage;
});
test('the release build drops EXPO_PUBLIC_QA, so ?unlock= never fakes the store on runout.win', () => {
  const s = read('scripts/demo-web.mjs');
  assert.match(s, /delete env\.EXPO_PUBLIC_QA/);
  assert.match(s, /spawn\('npx', \[[^\]]*\][^)]*\{[^}]*\benv\b[,}]/, 'the build gets that env');
  assert.doesNotMatch(s, /env: \{ \.\.\.process\.env/);
});
// A localStorage: quota = how many keys it holds before a write throws, as a full one does.
function shelf(quota = Infinity) {
  const m = new Map();
  return { m, getItem: k => m.get(k) ?? null, removeItem: k => m.delete(k),
    setItem: (k, v) => { if (!m.has(k) && m.size >= quota) throw new DOMException('full', 'QuotaExceededError'); m.set(k, String(v)); } };
}
const files = async (v, ls) => {
  if (ls) globalThis.localStorage = ls;
  const { jsonFiles } = await import('../../src/progress/jsonfile.ts'), { File, Paths } = await import(`../../demo/fs.js?${v}`);
  return jsonFiles(n => new File(Paths.document, n));
};
test('the web saves are localStorage keys runout:<name> and survive a reload', async () => {
  const ls = shelf(), a = await files('visit1', ls);
  assert.equal(a.saveJson('profile', { xp: 5 }), true); assert.equal(a.saveJson('profile', { xp: 9 }), true);
  assert.deepEqual([...ls.m.keys()].sort(), ['runout:profile.bak.json', 'runout:profile.json']);
  const b = await files('visit2', ls); // a reload: a new module over the same storage
  assert.equal(b.loadJson('profile'), '{"xp":9}');
  delete globalThis.localStorage;
});
test('a tab whose saves another tab changed writes nothing more', async () => {
  assert.doesNotMatch(read('demo/fs.js'), /\(\?<[!=]/, 'no regex lookbehind: Safari before 16.4 fails to parse the page');
  const heard = []; globalThis.addEventListener = (t, f) => { if (t === 'storage') heard.push(f); };
  const ls = shelf(), tab = await files('tabs', ls);
  for (const f of heard) { f({ key: 'runout:.probe' }); f({ key: 'runout:settings.new.json' }); } // a tab opening, a save on its way
  assert.equal(tab.saveJson('account', { id: 'OLD' }), true, 'not stale: two tabs opening must not reload each other for ever');
  ls.setItem('runout:account.json', '{"id":"NEW"}'); for (const f of heard) f({ key: 'runout:account.json' }); // the other tab linked
  assert.equal(tab.saveJson('account', { id: 'OLD', sync: false }), false, 'the stale tab cannot write');
  assert.equal(ls.getItem('runout:account.json'), '{"id":"NEW"}', 'the other tab\'s account stays');
  for (const f of heard) f({ key: 'ref' }); // a key that is not a save changes nothing more
  delete globalThis.addEventListener; delete globalThis.localStorage;
});
test('full or blocked web storage never throws out of a save', async () => {
  const full = await files('full', shelf(2)); // the probe fits; a third file is one too many
  assert.equal(full.saveJson('a', { n: 1 }), true);
  assert.equal(full.saveJson('b', { n: 1 }), false, 'full: the save says it failed');
  assert.equal(full.loadJson('a'), '{"n":1}', 'and the saved file is still there');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } });
  const mem = await files('blocked');
  assert.equal(mem.saveJson('profile', { xp: 1 }), true, 'blocked: the visit plays from memory');
  assert.equal(mem.loadJson('profile'), '{"xp":1}');
  delete globalThis.localStorage;
});
test('each demo swap of a package has every name the game imports from it', () => {
  const swaps = [...read('demo/metro.config.js').match(/const SWAP = \{([^}]*)\}/)[1].matchAll(/'([^']+)': '(demo\/[^']+)'/g)];
  assert.ok(swaps.length >= 2);
  const files = readdirSync(new URL('../../src', import.meta.url), { recursive: true }).filter(f => /\.tsx?$/.test(f));
  for (const [, pkg, swap] of swaps) {
    const src = read(swap), have = names(src);
    for (const f of files) for (const [, def, list = ''] of read(`src/${f}`).matchAll(new RegExp(`import (\\w+)?(?:, )?(?:\\{([^}]*)\\})? from '${pkg}'`, 'g'))) {
      if (def) assert.match(src, /^export default /m, `src/${f} imports the default of ${pkg}`);
      for (const n of list.split(',').map(s => s.trim()).filter(n => n && !n.startsWith('type '))) assert.ok(have.includes(n), `src/${f} imports ${n} from ${pkg}`);
    }
  }
});
test('the demo zooms a desktop window to a big phone and leaves a phone at 1', async () => {
  const { zoomOf } = await import('../../demo/zoom.ts');
  for (const [w, h] of [[852, 393], [932, 430], [390, 844], [375, 667]]) assert.equal(zoomOf(w, h), 1, `${w}x${h}`);
  assert.ok(Math.abs(zoomOf(1651, 990) - 1651 / 932) < 1e-9); // wide: the width decides
  assert.equal(zoomOf(1864, 1290), 2); // tall for its width: the height can't pass 430 pt
});
test('a window that grows with the same shape tells Skia its new pixel ratio, after the zoom', async () => {
  const { zoomPage } = await import('../../demo/zoom.ts'), style = {}, seen = [];
  const window = Object.assign(new EventTarget(), { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, matchMedia: q => q });
  Object.assign(globalThis, { window, MouseEvent: class {}, Element: class {},
    document: { getElementById: () => null, documentElement: { style: { setProperty: (k, v) => { style[k] = +v; } } } } });
  try {
    zoomPage();
    assert.equal(window.matchMedia('(pointer: fine)'), '(pointer: fine)', 'every other query stays the browser\'s');
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', () => seen.push([style.zoom, window.devicePixelRatio]));
    Object.assign(window, { innerWidth: 1920, innerHeight: 1080 }); window.dispatchEvent(new Event('resize'));
    assert.deepEqual(seen, [[1920 / 932, 1920 / 932]]);
  } finally { for (const k of ['window', 'document', 'MouseEvent', 'Element']) delete globalThis[k]; }
});
