// Run: npm test. The Shelf on a device (useShelf.ts), run as the phone apps and the web game run it, with React Native, the
// account and the online files faked: which platform shows it and asks the server, and for whom.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { TERMS } from '../online/protocol.ts';
import { cardOf, SAY, seen } from '../online/shelf.ts';
import { codeOf } from '../workshop/format.ts';
import { disk } from '../phone.mjs';
const { loadTables } = await import('../workshop/save.ts');

const it = globalThis.__shelf = { os: 'web', local: {}, full: true, id: 'ME' }, url = js => ({ url: `data:text/javascript,${encodeURIComponent(`const it = globalThis.__shelf; ${js}`)}`, shortCircuit: true });
const FAKES = { 'react-native': 'export const Platform = { OS: it.os };', 'expo-clipboard': 'export const setStringAsync = async () => true;', react: "const one = v => { const k = it.i++; if (!(k in it.slots)) it.slots[k] = v(); return k; }; export const useState = v => { const k = one(() => (typeof v === 'function' ? v() : v)), s = it.slots; return [s[k], x => { s[k] = typeof x === 'function' ? x(s[k]) : x; }]; }, useReducer = (f, v) => [v, () => {}], useRef = v => it.slots[one(() => ({ current: v }))], useEffect = f => { one(() => { it.after.push(f); return 1; }); };", '../online/device': 'export const loadLocal = () => it.local, blockCall = async () => ({});',
  '../account/device': "export const BASE = '', cloud = { account: () => ({ id: it.id }) }, unlock = { full: () => it.full };" };
registerHooks({ resolve: (s, c, next) => (FAKES[s] ? url(`${FAKES[s]} // ${it.os}`) : next(s, c)) });

const grown = { terms: TERMS, band: 'adult' }, staff = { rows: [], pid: 'P', staff: true };
const TABLE = codeOf({ balls: [[0, 5588, 5588], [1, 2500, 2500]], pieces: [], goal: { kind: 0, ball: 1, shots: 3 }, proof: [{ ang: 0, speed: 1, a: 0, b: 0, elev: 0 }] }); // the code of one proven table
let n = 0;
// A hook as a screen runs it, with the fake React above: each call of the answer draws it once more, and leave() takes it down.
const mount = hook => { const slots = [], ends = [], draw = () => { it.slots = slots; it.i = 0; it.after = []; const now = hook(); ends.push(...it.after.map(f => f())); return now; }; draw(); draw.leave = () => ends.forEach(f => f?.()); return draw; }, tabsOf = shelf => mount(shelf.useTab)().all, answered = () => new Promise(r => setTimeout(r, 5));
// The app started anew on a platform, for a player, over a server that gives these answers in turn (the last one again and again).
async function app(os, local = grown, ...answers) {
  Object.assign(it, { os, local, full: true, id: 'ME' }); const sent = [];
  globalThis.fetch = async (to, init) => { sent.push([to, JSON.parse(init.body)]); const [status, body] = answers.length > 1 ? answers.shift() : answers[0] ?? [200, staff]; return { status, json: async () => body }; };
  return { sent, shelf: await import(`./useShelf.ts?${++n}`) };
}

test('the phone apps: no call of any kind, only the tab Yours, and one line in place of the key to post', async () => {
  for (const os of ['ios', 'android']) {
    disk.set('workshop.json', JSON.stringify({ tables: [{ code: TABLE, name: [1, 1], shelf: 'A', state: 1 }], tab: 'Shelf' }));
    const { shelf, sent } = await app(os), bar = mount(shelf.useTab); await shelf.askMine(); bar().told(); assert.strictEqual(bar().at, 'Yours', 'also with the tab and a posted table of a web game in the file');
    assert.deepStrictEqual(loadTables().map(o => cardOf(seen(o, os))), ['Proven · Par 1']);
    const said = [await shelf.askMine(), await shelf.oneTable('new'), await shelf.reportTable('T'), await shelf.takeOff('T')]; await shelf.post.send({ t: { balls: [[0, 5588, 5588]], pieces: [], goal: { kind: 255, ball: 0, shots: 0 }, proof: [] }, name: [0, 0] }, 1);
    assert.deepStrictEqual([sent, said, tabsOf(shelf), shelf.profiled(), shelf.post.line()], [[], [null, null, null, null], ['Yours'], false, 'phone'], os);
  }
});
test('the web game: the same calls go out, and the tabs follow the answer', async () => {
  const { shelf, sent } = await app('web'); assert.deepStrictEqual([tabsOf(shelf), shelf.post.line()], [['Yours', 'Shelf'], 'post']);
  await shelf.askMine(); await shelf.takeOff('T'); assert.deepStrictEqual(sent, [['/api/tables', { id: 'ME', tab: 'mine' }], ['/api/table/remove', { id: 'ME', t: 'T' }]]);
  assert.deepStrictEqual([tabsOf(shelf), shelf.own('P'), shelf.own('Q'), shelf.own()], [['Yours', 'Shelf', 'Waiting'], true, false, false]);
  it.id = 'YOU'; assert.deepStrictEqual([tabsOf(shelf), shelf.own('P')], [['Yours', 'Shelf'], false], 'the answer was of another account');
});
test('a player with no online profile, or one under 13, is not asked about: no account id leaves the device', async () => {
  for (const local of [{ terms: 0, band: null }, { terms: TERMS, band: null }, { terms: TERMS, band: 'unknown' }, { terms: TERMS, band: 'under13' }]) {
    const { shelf, sent } = await app('web', local); assert.strictEqual(await shelf.askMine(), null); assert.deepStrictEqual(sent, []);
    await shelf.oneTable('new'); await shelf.reportTable('T'); assert.deepStrictEqual(sent.map(s => s[1]), [{ t: 'new' }, { t: 'T' }], JSON.stringify(local));
  }
});
test('a call with no answer leaves the last answer; a refusal takes its place and is asked again at the next tap', async () => {
  const { shelf } = await app('web', grown, [200, staff], [503, {}], [403, { error: 'banned' }]);
  await shelf.askMine(); assert.strictEqual(await shelf.askMine(), null); shelf.askAgain(); assert.deepStrictEqual(shelf.mineOf(), staff);
  await shelf.askMine(); assert.strictEqual(shelf.mineOf(), 'banned'); shelf.askAgain(); assert.strictEqual(shelf.mineOf(), undefined);
});
test('the tab used last opens again; Waiting, once the server named the player staff, and not after the player picked a tab or posted', async () => {
  const start = async (tab, before = () => {}) => { disk.set('workshop.json', JSON.stringify({ tables: [], tab })); const { shelf } = await app('web'); before(shelf); return { shelf, draw: mount(() => shelf.useTab()) }; };
  assert.strictEqual((await start('Shelf')).draw().at, 'Shelf'); assert.strictEqual((await start('x')).draw().at, 'Yours');
  const { shelf, draw } = await start('Waiting'); assert.strictEqual(draw().at, 'Yours'); draw().told(); assert.strictEqual(draw().at, 'Yours', 'no answer yet');
  await shelf.askMine(); draw().told(); assert.deepStrictEqual([draw().at, draw().all], ['Waiting', ['Yours', 'Shelf', 'Waiting']]);
  for (const t of ['Shelf', 'Yours']) { draw().to(t); draw().told(); assert.strictEqual(draw().at, t); }
  const picked = await start('Waiting'); picked.draw().to('Yours'); await picked.shelf.askMine(); picked.draw().told(); assert.strictEqual(picked.draw().at, 'Yours', 'the player picked it');
  const posted = await start('Waiting', shelf => { shelf.landing.at = 0; }); posted.shelf.landing.at = -1; await posted.shelf.askMine(); posted.draw().told(); assert.strictEqual(posted.draw().at, 'Yours', 'after a post, the own tables');
});
test('Waiting: the app picks no table, at the start or after a verdict, so a second tap judges nothing', async () => {
  const code = TABLE, rows = ['A', 'B', 'C'].map(id => ({ id, code, a: 0, b: 0, par: 1, state: 0, flag: 0 }));
  const { shelf, sent } = await app('web', grown, [200, { rows }], [200, { ok: true }]), draw = mount(() => shelf.useTables('waiting')), judged = () => sent.filter(s => s[0].endsWith('judge')).map(s => [s[1].t, s[1].keep]); await answered();
  assert.deepStrictEqual([draw().rows.length, draw().at, await draw().rule(true), judged()], [3, -1, '', []], 'nothing is picked');
  draw().pick(1); const { rule } = draw(); assert.deepStrictEqual(await Promise.all([rule(true), rule(true)]), ['Kept.', ''], 'two taps at once');
  assert.deepStrictEqual([await rule(true), await draw().rule(true), draw().rows.map(r => r.id), draw().at, judged()], ['', '', ['A', 'C'], -1, [['B', true]]], 'and a late one, on the old screen and on the new');
  draw().pick(1); assert.strictEqual(await draw().rule(false), 'Removed.'); assert.deepStrictEqual([draw().rows.map(r => r.id), draw().at, judged()], [['A'], -1, [['B', true], ['C', false]]]);
  draw().pick(0); await draw().rule(true); await answered(); assert.deepStrictEqual(sent.filter(s => s[0] === '/api/tables').length, 2, 'after the last one here the server is asked for more');
});
test('Waiting, a slow answer: the staff leave and come back before it, and the table they tap is the one they get', async () => {
  const code = TABLE, rows = ['X', 'Y', 'Z'].map(id => ({ id, code, a: 0, b: 0, par: 1, state: 0, flag: 0 }));
  for (const way of ['to Shelf and back', 'Play and back']) for (const when of ['before the tap', 'after the tap', 'before the return']) for (const status of [200, 409]) {
    const { shelf } = await app('web'), judged = [], slow = []; // each verdict is answered by hand
    globalThis.fetch = async (to, init) => { const b = JSON.parse(init.body); if (to.endsWith('judge')) { judged.push(b.t); if (b.t === 'X') { await new Promise(r => slow.push(r)); if (status === 409) return { status, json: async () => ({ error: 'gone' }) }; } return { status: 200, json: async () => ({ ok: true }) }; } return { status: 200, json: async () => ({ rows }) }; };
    const old = mount(() => shelf.useTables('waiting')); await answered(); old().pick(0); const said = old().rule(true); await answered();
    old.leave(); if (way !== 'Play and back') shelf.letGo(); const come = async () => { slow[0](); await said; await answered(); }; if (when === 'before the return') await come();
    const draw = mount(() => shelf.useTables('waiting')); await answered(); const seen = draw(), y = seen.rows.findIndex(r => r.id === 'Y');
    if (way === 'Play and back') assert.strictEqual(seen.rows.length, when === 'before the return' && status === 200 ? 2 : 3, 'a verdict that came while no screen showed the list takes the table off it');
    if (when === 'before the tap') await come(); assert.deepStrictEqual(draw().rows, seen.rows, 'the list stays as it is drawn'); seen.pick(y); if (when === 'after the tap') await come();
    assert.strictEqual(draw().rows[draw().at].id, 'Y', `${way}, the answer ${status} ${when}`); await draw().rule(true); assert.deepStrictEqual(judged, ['X', 'Y']); draw.leave();
  }
});
test('a tap on the tab that is open keeps its list, and counts as a pick by hand', async () => {
  const rows = ['X', 'Y', 'Z'].map(id => ({ id, code: TABLE, a: 0, b: 0, par: 1, state: 0, flag: 0 }));
  for (const [name, tab] of [['Shelf', 'shelf'], ['Waiting', 'waiting']]) {
    const { shelf, sent } = await app('web', grown, [200, staff], [200, { rows }]); await shelf.askMine(); const bar = mount(shelf.useTab); bar().to(name);
    const list = mount(() => shelf.useTables(tab)); await answered(); list().pick(1); bar().to(name); await answered();
    assert.deepStrictEqual([bar().at, list().rows?.length, list().at, sent.filter(s => s[1].tab === tab).length], [name, 3, 1, 1]);
  }
  disk.set('workshop.json', JSON.stringify({ tables: [], tab: 'Waiting' })); const { shelf } = await app('web', grown, [200, staff]), bar = mount(shelf.useTab);
  bar().to('Yours'); await shelf.askMine(); bar().told(); assert.strictEqual(bar().at, 'Yours');
});
test('a late answer to the Shelf changes nothing of the list of Waiting that is kept while a table is played', async () => {
  const rows = ['X', 'Y', 'Z'].map(id => ({ id, code: TABLE, a: 0, b: 0, par: 1, state: 0, flag: 0 }));
  const { shelf } = await app('web', grown, [200, { rows }]), old = mount(() => shelf.useTables('shelf')); await answered(); const { drop } = old(); old.leave(); shelf.letGo();
  const wait = mount(() => shelf.useTables('waiting')); await answered(); wait.leave(); drop(r => r.id === 'X');
  const back = mount(() => shelf.useTables('waiting')); assert.deepStrictEqual([back().rows.map(r => r.id), back().at], [['X', 'Y', 'Z'], -1]);
});
test('Waiting: a tap between a change of the list and its next draw picks the table that was drawn there, or none', async () => {
  const code = TABLE, rows = ['X', 'Y', 'Z'].map(id => ({ id, code, a: 0, b: 0, par: 1, state: 0, flag: 0 }));
  const { shelf, sent } = await app('web', grown, [200, { rows }], [200, { ok: true }]), draw = mount(() => shelf.useTables('waiting')); await answered(); draw().pick(0);
  const drawn = draw(); drawn.pick(1); assert.strictEqual(await drawn.rule(true), '', 'the panel still showed X'); draw().pick(0); const before = draw(); await before.rule(true); before.pick(0); assert.strictEqual(draw().at, -1, 'X is gone');
  before.pick(1); assert.strictEqual(draw().rows[draw().at].id, 'Y'); draw().drop(r => r.id === 'Z'); assert.strictEqual(draw().rows[draw().at].id, 'Y', 'the picked table stays the picked one'); assert.strictEqual(sent.filter(s => s[0].endsWith('judge')).length, 1);
});
test('Waiting: a table that changed under the screen loads the list again and says nothing; no answer says so', async () => {
  for (const [status, body, words] of [[409, { error: 'gone' }, ''], [503, { error: 'db' }, 'The Shelf is not here right now. Your tables and codes still work.']]) {
    const code = TABLE, row = { id: 'A', code, a: 0, b: 0, par: 1, state: 0, flag: 0 };
    const { shelf } = await app('web', grown, [200, { rows: [row, { ...row, id: 'B' }] }], [status, body], [200, { rows: [row] }]), draw = mount(() => shelf.useTables('waiting')); await answered();
    draw().pick(1); assert.strictEqual(await draw().rule(true), words); await answered(); assert.deepStrictEqual([draw().rows.map(r => r.id), draw().at], [['A'], -1]);
  }
});

// App.tsx and the screens are React Native, so their wiring is read, not run.
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), once = (src, line, why) => assert.strictEqual(src.split(line).length - 1, 1, why);
test('App: a link is read on the platform the app runs on, opens in place of a first match, and leaves the address with its table', () => {
  const app = read('../../App.tsx');
  once(app, 'let shelfLink = linkOf(Platform.OS, globalThis.location?.search);', 'the platform decides'); once(app, '!checkoutLink.state && !shelfLink && firstRun()', 'no first match');
  once(app, "useEffect(() => { if (shelfLink && !linked) { shelfLink = ''; history.replaceState(history.state, '', dropLink(location.href)); } }, [linked]);", 'left');
});
test('a second tap on "Post to the Shelf" in the same frame posts nothing', () => { once(read('./ShelfPost.tsx'), 'const go = () => { if (sent.current) return; sent.current = true; run().finally(() => { sent.current = false; }); };', 'a state would still be the old one'); });
test('what cannot be undone asks a second tap: report, block and take off in the menu, Take off and Remove on an own card, Remove of the staff', () => {
  once(read('./TableMenu.tsx'), "if (busy) return; if (sure !== did) { setSaid(''); return setSure(did); }\n", 'the menu');
  once(read('./screens/Shelf.tsx'), 'if (!keep && !sure) return setSure(true);\n', 'the staff');
  const own = read('./screens/Workshop.tsx'); once(own, 'const remove = () => { if (!sure) return setSure(true);', 'Remove'); once(own, 'const off = async () => {\n    if (!sure) return setSure(true); setSure(false);\n', 'Take off');
});
test('Take off on a table that is not there any more says so and shows the fresh state', () => {
  once(read('./TableMenu.tsx'), "if (!ok) return setSaid(SAY.gone);\n    const words = ok === 'none' ? SAY.off : WORDS[did][2];\n", 'the menu');
  once(read('./screens/Workshop.tsx'), "if (!done) return say(SAY.gone); if (done === 'none') { say(SAY.off); return ask(); }\n", 'the own card');
});
test('Waiting: with no table picked its panel says what to do', () => { assert.strictEqual(SAY.look, 'Tap a table to look at it.'); once(read('./screens/Shelf.tsx'), 'hid={menu} empty={SAY.look}\n', 'the words of the panel'); });
test('the Workshop shows the Shelf on its tab alone, and each own card as the platform it runs on shows it', () => {
  const own = read('./screens/Workshop.tsx'); once(own, "return tabs.at === 'Yours' ? <Yours {...p} /> : <Shelf key={tabs.at} {...p} />;", 'the tab'); once(own, 'const cards = list.map(o => seen(o, Platform.OS)), own = cards[at];', 'the cards');
});
test('a save that fails is told: the id of a posted table, the rules agreed to, and the cards after the server spoke', () => {
  const post = read('./ShelfPost.tsx'), own = read('./screens/Workshop.tsx');
  once(post, 'landing.say = sb.posted(r.id) ? SAY.posted : SAY.unsaved;', 'the id'); once(read('../game/useSandbox.ts'), 'cur.current = save(cur.current); return !cur.current.failed; },', 'and the table says if it was saved');
  once(post, "if (keepMore({ rules: latest.current || RULES })) go(); else { setAt(null); setSay('Not saved'); }", 'the rules: nothing is posted');
  once(own, "if (saveTables(now)) setList(now); else if (words !== SAY.unsaved) say('Not saved');", 'the answer of mine, but the words that the post went through stay');
  once(own, 'useEffect(() => { on.current = true; ask(opened.current); return', 'only the first answer'); assert(own.indexOf('opened = useRef(landing.say)') < own.indexOf('useToast(() =>'), 'read before the toast takes them'); once(own, "if (saveTables(left)) setList(left); else say('Not saved');", 'Take off');
});
