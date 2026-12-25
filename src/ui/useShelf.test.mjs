// Run: npm test. The Shelf on a device (useShelf.ts), run as the phone apps and the web game run it, with React Native, the
// account and the online files faked: which platform shows it and asks the server, and for whom.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { TERMS } from '../online/protocol.ts';
import '../phone.mjs';

const it = globalThis.__shelf = { os: 'web', local: {}, full: true, id: 'ME' }, url = js => ({ url: `data:text/javascript,${encodeURIComponent(`const it = globalThis.__shelf; ${js}`)}`, shortCircuit: true });
const FAKES = { 'react-native': 'export const Platform = { OS: it.os };', 'expo-clipboard': 'export const setStringAsync = async () => true;', '../online/device': 'export const loadLocal = () => it.local, blockCall = async () => ({});',
  '../account/device': "export const BASE = '', cloud = { account: () => ({ id: it.id }) }, unlock = { full: () => it.full };" };
registerHooks({ resolve: (s, c, next) => (FAKES[s] ? url(`${FAKES[s]} // ${it.os}`) : next(s, c)) });

const grown = { terms: TERMS, band: 'adult' }, staff = { rows: [], pid: 'P', staff: true };
let n = 0;
// The app started anew on a platform, for a player, over a server that gives these answers in turn (the last one again and again).
async function app(os, local = grown, ...answers) {
  Object.assign(it, { os, local, full: true, id: 'ME' }); const sent = [];
  globalThis.fetch = async (to, init) => { sent.push([to, JSON.parse(init.body)]); const [status, body] = answers.length > 1 ? answers.shift() : answers[0] ?? [200, staff]; return { status, json: async () => body }; };
  return { sent, shelf: await import(`./useShelf.ts?${++n}`) };
}

test('the phone apps: no call of any kind, only the tab Yours, and one line in place of the key to post', async () => {
  for (const os of ['ios', 'android']) {
    const { shelf, sent } = await app(os);
    const said = [await shelf.askMine(), await shelf.oneTable('new'), await shelf.reportTable('T'), await shelf.takeOff('T'), await shelf.judge('T', true)]; await shelf.post.send({ t: { balls: [[0, 5588, 5588]], pieces: [], goal: { kind: 255, ball: 0, shots: 0 }, proof: [] }, name: [0, 0] }, 1);
    assert.deepStrictEqual([sent, said, shelf.tabs(), shelf.profiled(), shelf.post.line()], [[], [null, null, false, false, false], ['Yours'], false, 'phone'], os);
  }
});
test('the web game: the same calls go out, and the tabs follow the answer', async () => {
  const { shelf, sent } = await app('web'); assert.deepStrictEqual([shelf.tabs(), shelf.post.line()], [['Yours', 'Shelf'], 'post']);
  await shelf.askMine(); await shelf.judge('T', true); assert.deepStrictEqual(sent, [['/api/tables', { id: 'ME', tab: 'mine' }], ['/api/table/judge', { id: 'ME', t: 'T', keep: true }]]);
  assert.deepStrictEqual([shelf.tabs(), shelf.own('P'), shelf.own('Q'), shelf.own()], [['Yours', 'Shelf', 'Waiting'], true, false, false]);
  it.id = 'YOU'; assert.deepStrictEqual([shelf.tabs(), shelf.own('P')], [['Yours', 'Shelf'], false], 'the answer was of another account');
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

// App.tsx and the screens are React Native, so their wiring is read, not run.
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), once = (src, line, why) => assert.strictEqual(src.split(line).length - 1, 1, why);
test('App: a link is read on the platform the app runs on, opens in place of a first match, and leaves the address with its table', () => {
  const app = read('../../App.tsx');
  once(app, 'let shelfLink = linkOf(Platform.OS, globalThis.location?.search);', 'the platform decides'); once(app, '!checkoutLink.state && !shelfLink && firstRun()', 'no first match');
  once(app, "useEffect(() => { if (shelfLink && !linked) { shelfLink = ''; history.replaceState(history.state, '', dropLink(location.href)); } }, [linked]);", 'left');
});
test('Waiting: after the last table here is judged, the server is asked for more', () => { once(read('./screens/Shelf.tsx'), 'drop(x => x.id === r.id); if (rows.length === 1) again();', 'the staff see "No tables yet." only when none wait'); });
test('a second tap on "Post to the Shelf" in the same frame posts nothing', () => { once(read('./ShelfPost.tsx'), 'const go = () => { if (sent.current) return; sent.current = true; run().finally(() => { sent.current = false; }); };', 'a state would still be the old one'); });
test('what cannot be undone asks a second tap: report, block and take off in the menu, Take off and Remove on an own card, Remove of the staff', () => {
  once(read('./TableMenu.tsx'), "if (busy) return; if (sure !== did) { setSaid(''); return setSure(did); }\n", 'the menu');
  once(read('./screens/Shelf.tsx'), 'if (busy) return; if (!keep && !sure) return setSure(true);\n', 'the staff');
  const own = read('./screens/Workshop.tsx'); once(own, 'const remove = () => { if (!sure) return setSure(true);', 'Remove'); once(own, 'const off = async () => {\n    if (!sure) return setSure(true); setSure(false);\n', 'Take off');
});
test('a save that fails is told: the id of a posted table, the rules agreed to, and the cards after the server spoke', () => {
  const post = read('./ShelfPost.tsx'), own = read('./screens/Workshop.tsx');
  once(post, "landing.say = sb.posted(r.id) ? SAY.posted : 'Posted, but this device could not save that.';", 'the id'); once(read('../game/useSandbox.ts'), 'cur.current = save(cur.current); return !cur.current.failed; },', 'and the table says if it was saved');
  once(post, "if (keepMore({ rules: latest.current || RULES })) go(); else { setAt(null); setSay('Not saved'); }", 'the rules: nothing is posted');
  once(own, "if (saveTables(now)) setList(now); else say('Not saved');", 'the answer of mine'); once(own, "if (saveTables(left)) setList(left); else say('Not saved');", 'Take off');
});
