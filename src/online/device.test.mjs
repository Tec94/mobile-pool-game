// Run: npm test. Two phones in a live match, with the app's own socket hook (device.ts useNet) and the real match server
// (site/worker.js Match) on one clock that the test moves, and the network between them broken: a phone changes networks
// (its socket dies and nobody says so), a new socket that never opens, no network, an app in the background, an app that
// was killed, a server that restarts. React, React Native and the account are faked. match.prop.test.mjs has the same
// server with the messages in any order; here the timers, the sockets and the words on the screen are under test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { mock, test } from 'node:test';
import ts from 'typescript';
import { dice } from '../forall.mjs';
import { disk } from '../phone.mjs';
import { d1 } from '../../site/test/d1.mjs';
import { namespace } from '../../site/test/do.mjs';
import { candsFor, holeOf, potPay } from '../ai/turn.ts';
import { fouled, hustler, newLedger, newRack, noteShot, online, rackOver, settle } from '../progress/pay.ts';
import { newLook } from '../render/balls.ts';
import { P } from '../physics/engine.ts';
import { handCue, judge, legalSpot, newRec, record, setCall, spotBall } from '../rules/rules.ts';
import { foePts, next, onScreen, start, step as feed, waited } from './match.ts';
import { begin, cueAt, matchOver, nextRack, placeCue, play, rackAt, stateHash } from './replay.ts';

const it = globalThis.__net = {}, url = js => ({ url: `data:text/javascript,${encodeURIComponent(`const it = globalThis.__net; ${js}`)}`, shortCircuit: true });
const FAKES = { 'react-native': "export const Platform = { OS: 'ios' }, StyleSheet = { create: x => x }, View = 0, AppState = { addEventListener: (_, f) => { const p = it.cur; p.heard.add(f); return { remove: () => p.heard.delete(f) }; } };",
  // For the frame loop of the table (useGameLoop.ts): nothing is drawn, heard or shown, and no frame waits to be shown.
  '@shopify/react-native-skia': "const any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any), apply: () => any, construct: () => any }); export const Skia = any;", 'react-native-worklets': 'const no = () => {}; export { no as scheduleOnUI, no as createWorkletRuntime, no as runOnRuntimeAsync };',
  'react-native-reanimated': 'const no = () => {}; export const useSharedValue = value => ({ value }), useDerivedValue = useSharedValue, useFrameCallback = () => ({ setActive: no }), Easing = {}; export { no as cancelAnimation, no as useAnimatedReaction, no as withRepeat, no as withTiming };', 'expo-haptics': 'export {};', '../sound/play': 'const no = () => {}; export { no as one, no as table };',
  '../ui/ShotControls': 'export const RAIL_FONT = null;', '../ui/slab': 'export const feel = () => {};', '../ui/hud': 'export const warns = () => false;',
  react: 'export const useCallback = f => f; const one = v => { const k = it.i++; if (!(k in it.cur.slots)) it.cur.slots[k] = v(); return k; }; export const useState = v => { const s = it.cur.slots, k = one(() => (typeof v === "function" ? v() : v)); return [s[k], x => { s[k] = x; }]; }, useRef = v => it.cur.slots[one(() => ({ current: v }))], useEffect = (f, deps) => { const p = it.cur, e = p.slots[one(() => { const e = {}; p.ends.push(() => e.end?.()); return e; })]; if (e.deps && deps?.every((d, i) => Object.is(d, e.deps[i]))) return; e.end?.(); e.deps = deps; e.end = f(); };',
  'react/jsx-runtime': 'export const jsx = (type, props) => ({ type, props }), jsxs = jsx, Fragment = 0;', '../../clip': 'export const update = 0;', '../../game/GameScreen': 'export const Game = "Game";', '../../theme': 'export const C = {}, FONT = {};', '../shell': 'export const Cta = 0, Shell = 0, useFrame = () => ({ side: 0, pad: { bottom: 0 } });', '../slab': 'export const Txt = 0, TYPE = {};',
  '../account/device': "export const BASE = 'https://do.test', cloud = { account: () => ({ id: it.cur.id }), heard: () => {} };" };
registerHooks({ resolve: (s, c, go) => (FAKES[s] ? url(FAKES[s]) : go(s, c)), load: (u, c, go) => (u.endsWith('.tsx') ? { format: 'module', shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(u), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText } : go(u, c)) });
const { Match, Queue } = await import('../../site/worker.js'), device = await import('./device.ts'), { Live } = await import(new URL('../ui/screens/Live.tsx', import.meta.url).href), { laid, useLiveMatch } = await import('../game/useLiveMatch.ts'), { useGameLoop } = await import('../game/useGameLoop.ts'), money = await import('../progress.ts');

const IDS = ['A'.repeat(26), 'B'.repeat(26)], PIDS = ['A'.repeat(12), 'B'.repeat(12)], CODE = 'ABCD2345', OPEN = 1, hash = t => stateHash(t.B, t.s), toPlay = s => (s.phase === 'over' ? 1 - s.breaker : s.turn);
const soon = setImmediate, idle = () => new Promise(r => soon(r)); // every promise of the server settles before the next event

// The world: one clock, its timers (each of the phone that set it), and the two phones.
let jobs = [], ids = 0, ns, h, ps;
const at = (ms, f, who = it.cur, every = 0) => { jobs.push({ id: ++ids, at: Date.now() + Math.max(0, ms || 0), f, who, every }); return ids; };
const drop = id => { jobs = jobs.filter(j => j.id !== id); };
Object.assign(globalThis, { setTimeout: (f, ms) => at(ms, f), setInterval: (f, ms) => at(ms, f, it.cur, ms), clearTimeout: drop, clearInterval: drop });
// f runs on phone p: its account, its hook state and its files.
const on = (p, f) => { const was = it.cur; it.cur = p; disk.clear(); for (const [k, v] of p.disk) disk.set(k, v); try { return f(); } finally { p.disk = new Map(disk); it.cur = was; } };
async function run(ms, until = () => false) {
  for (const end = Date.now() + ms; ;) {
    const j = jobs.filter(x => !x.who?.asleep).sort((x, y) => x.at - y.at || x.id - y.id)[0];
    if (!j || j.at > end) { await ns.advance(end - Date.now()); await pump(); if (!jobs.some(x => !x.who?.asleep && x.at <= end)) return; continue; }
    if (j.at > Date.now()) { await ns.advance(j.at - Date.now()); await pump(); if (jobs.some(x => !x.who?.asleep && x.at < j.at)) continue; }
    if (j.every) j.at = Date.now() + j.every; else drop(j.id);
    if (j.who) on(j.who, j.f); else j.f();
    await idle(); await pump();
    if (until()) return;
  }
}
// The app's end of a socket. p.net: ok, off (a connect fails at once) or mute (nothing comes back, and nobody says so). p.hand: a handshake this slow. p.lag: what the server says takes this long.
const LAG = 60;
globalThis.WebSocket = class WebSocket {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  readyState = 0; end = null; dead = false; inAt = 0; outAt = 0;
  constructor(to) {
    this.p = it.cur; this.p.socks.push(this);
    if (this.p.net === 'off') at(LAG, () => this.shut(1006)); else if (this.p.net === 'mute') this.dead = true;
    else at(this.p.hand ?? LAG, () => { h.connect(new URL(to).pathname + new URL(to).search).then(end => { if (this.dead) return void end.drop(); // one closed while it connects opens all the same, as on Android (WebSocketModule.kt close)
      this.end = end; this.readyState = 1; on(this.p, () => this.onopen?.()); }); });
  }
  send(m) { if (!this.readyState) throw Error('INVALID_STATE_ERR'); if (this.readyState === 1 && !this.dead) { this.outAt = Math.max(this.outAt, Date.now() + LAG); at(this.outAt - Date.now(), () => { if (!this.dead && this.end.readyState === OPEN) this.end.send(m); }, null); } }
  close() { const was = this.readyState; if (was > 1) return; this.readyState = 2; if (was && !this.dead) { at(LAG, () => this.end.close(), null); at(Math.max(LAG * 2, this.inAt - Date.now() + 1), () => this.shut(1000)); } } // a dead one's close can take minutes
  shut(code) { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.({ code }); }
  // What the server sent, LAG later and in order; then its close.
  take() {
    if (!this.end || this.dead || this.readyState > 2) return; // one that closes still gives what was on its way, as React Native's does
    const late = f => { this.inAt = Math.max(this.inAt, Date.now() + (this.p.lag ?? LAG)); at(this.inAt - Date.now(), () => { if (!this.dead && this.readyState < 3) f(); }, this.p); };
    for (const m of this.end.got.splice(0)) late(() => this.onmessage?.({ data: m }));
    if (this.end.readyState !== OPEN && !this.told) { this.told = true; late(() => this.shut(this.end.closeCode)); }
  }
};
async function pump() { for (const p of ps) { for (const s of p.socks) s.take(); if (p.live?.now && !p.asleep) on(p, () => look(p)); } await idle(); }

// The app opens on the match: Live's Match, and its table as useLiveMatch.ts plays it (match.prop.test.mjs look and rest).
const open = (p, hook) => on(p, () => { Object.assign(p, { slots: {}, ends: [], heard: new Set(), t: null, anim: null, reset: 0, due: 0 }); it.i = 0; p.live = hook(); }), mount = (p, code, back = on(p, device.liveLeft)) => open(p, () => device.useNet(code, FROM)); // each start of the app reads the file first
const leave = p => on(p, () => { p.ends.forEach(f => f?.()); p.live = null; });
// The app opened again after it was killed: App.tsx goes to the match it was in. false = it starts at Home.
const reopen = p => { const was = on(p, device.liveLeft); if (was) { mount(p, was.code, was); p.back = Date.now(); } return was; };
const free = p => { const n = p.live.now(); return !!n.official && !!p.t && n.up && !n.end && !p.anim && toPlay(p.t.s) === p.k && n.shown === n.steps.length && !matchOver(n.setup, p.t); };
function look(p) {
  const n = p.live.now(); if (!n.official) return;
  if (p.reset !== n.reset) { p.reset = n.reset; p.t = onScreen(n); p.anim = null; p.laid++; }
  const s = next(n);
  if (s && !p.anim) { const a = p.anim = { turn: s.turn, after: play(n.setup, p.t, s) }; at(a.after.roll, () => { if (p.anim !== a) return; p.anim = null; if (p.game) { money.reloadProfile(); ruled(p, p.t.s.phase === 'over' ? nextRack(n.setup, p.t) : p.t, s, a.after); } p.t = a.after; p.live.feed({ t: 'shown', turn: a.turn, hash: hash(p.t) }); }); }
  if (!p.due && free(p)) p.due = at(p.think, () => { p.due = 0; if (free(p)) shoot(p); });
}
function shoot(p) {
  const d = p.dice, s = p.t.s, step = p.game ? pot(p.t, d) : s.choice ? { t: 'pick', i: d.int(0, s.choice.length - 1) } : { t: 'shot', shot: { ang: d.next() * 6 - 3, speed: 0.2 + d.next(), a: 0, b: 0 } };
  p.made.push({ ...step, turn: p.live.now().steps.length }); p.live.feed({ t: 'mine', step });
}
// A player who is paid goes for a pot, calls its pocket, and puts a ball in hand where the pot is easiest.
function pot({ B, ids, s }, d) {
  if (s.choice) return { t: 'pick', i: d.int(0, s.choice.length - 1) };
  if (s.phase !== 'play') return { t: 'shot', shot: { ang: 0, speed: 9 + d.next(), a: 0, b: 0 } };
  const spots = [[B[0].x, B[0].y], ...(s.hand ? Array.from({ length: 12 }, () => [d.next() * P.L, d.next() * P.W]) : [])].filter(([x, y]) => !s.hand || legalSpot(B, x, y, s.hand));
  const best = spots.flatMap(at => candsFor([{ ...B[0], x: at[0], y: at[1], on: true }, ...B.slice(1)], ids, s).map(c => ({ ...c, at }))).reduce((a, c) => (!a || c.tol > a.tol ? c : a), null), shot = best ? { ang: best.aim + (d.next() - 0.5) * 0.01, speed: 2.5, a: 0, b: 0 } : { ang: d.next() * 6 - 3, speed: 0.2 + d.next(), a: 0, b: 0 };
  return { t: 'shot', shot, ...(s.hand && (best?.at ?? spots[0]) && { at: best?.at ?? spots[0] }), ...(best && s.game === 8 && { call: holeOf(best) }) };
}
const DB = d1(); let FROM; // how the app opens the match
async function world(seed = 1, { think = 2000, race = 1, game = 9, slow = 0, Server = Match, as = { friend: false, stakes: undefined } } = {}) {
  FROM = as; mock.timers.reset(); jobs = []; ps = []; DB.db.exec('DELETE FROM matches; DELETE FROM players; DELETE FROM rated; DELETE FROM ratings');
  ns = namespace({ mock }, Server, { DB, RC_SECRET: 'off' }); h = ns.get(CODE);
  ps = [0, 1].map(k => ({ k, id: IDS[k], net: 'ok', asleep: false, disk: new Map(), socks: [], heard: new Set(), ends: [], made: [], laid: 0, think, dice: dice(seed * 2 + k), live: null }));
  for (const k of [0, 1]) DB.db.prepare('INSERT INTO players (id, pid, name, band, terms, code, created_at) VALUES (?, ?, ?, ?, 1, ?, 0)').run(IDS[k], PIDS[k], ['Alice', 'Bob'][k], 'adult', 'AB'[k].repeat(8));
  DB.db.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created, accepted, ranked, async, turn, due) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 0, ?)').run(CODE, ...PIDS, game, race, seed, Date.now(), Date.now(), 1 - slow, slow, Date.now() + 86_400_000); // slow = turn by turn
  return ps;
}
const server = async () => Object.fromEntries(await h.storage.get(['log', 'table', 'joined', 'end', 'away']));
// The trouble. gone = the server hears of the lost socket only this late (ms), or never.
const die = (p, gone) => { for (const s of p.socks) if (!s.dead && s.readyState < 2) { s.dead = true; if (s.end) { s.end.answers = false; if (gone !== undefined) at(gone, () => s.end.drop(), null); } } }; // a change of network
const sleep = async (p, ms) => { p.asleep = true; if (ms > 20_000) die(p); at(ms, () => { p.asleep = false; for (const f of [...p.heard]) on(p, () => f('active')); }, null); };
const kill = p => { die(p, 0); for (const j of jobs.filter(x => x.who === p)) drop(j.id); p.live = null; p.heard = new Set(); p.made = []; };
const restart = () => { for (const p of ps) for (const s of p.socks) if (s.end && !s.dead) { s.end.drop(); } h.hibernate(); };

test('the two play a match to its end, and both have the server\'s result', async () => {
  const [a, b] = await world(1); mount(a, CODE); mount(b, CODE);
  await run(600_000, () => !!a.live.now().end && !!b.live.now().end);
  const s = await server(); assert(s.end, 'no end'); for (const p of ps) assert.deepEqual([p.live.now().end, hash(p.live.now().official)], [s.end, hash(s.table)]);
});

const said = s => s.end?.got.map(m => (m === 'pong' ? m : JSON.parse(m).t));
test('a socket that never opens is given up, and the next one plays on inside the grace', async () => {
  const [a, b] = await world(2); mount(a, CODE); mount(b, CODE); await run(1500); assert(a.live.now().up && b.live.now().up);
  a.net = 'mute'; die(a, 0); at(100, () => a.socks.at(-1).shut(1006), a); await run(6000); assert.equal(a.socks.at(-1).readyState, 0, 'the new one hangs');
  a.net = 'ok'; await run(20_000); assert(a.live.now().up, `still on the socket that never opened: ${a.socks.length} sockets`);
});
test('the quick queue: a socket that never opens is given up too', async () => {
  const [a] = await world(3, { Server: Queue }); a.net = 'mute'; open(a, () => device.useQueue()); await run(4000); a.net = 'ok'; await run(20_000);
  assert.equal((await h.storage.list({ prefix: 'p:' })).size, 1, `never in the queue: ${a.socks.length} sockets`); leave(a);
});
test('a socket let go that opens late is closed, and does not put the next one out', async () => {
  for (const Server of [Match, Queue]) for (const hand of [12_000, 14_000]) { // it opens before the next one is made, or once that one is up
    const [a, b] = await world(2, { Server }), why = `${Server.name}, ${hand} ms`; a.hand = hand; if (Server === Match) { mount(b, CODE); mount(a, CODE); } else open(a, () => device.useQueue());
    await run(1000); delete a.hand; await run(20_000); const [first, next] = a.socks; assert(first.end && first.readyState > 1, `${why}: the first one is still open`);
    assert.deepEqual([a.socks.length, next.readyState], [2, 1], `${why}: the second is the one in use`); if (Server === Match) assert(a.live.now().up && !a.live.now().stop, why); else assert.equal((await h.storage.list({ prefix: 'p:' })).size, 1, why);
    leave(a); if (b.live) leave(b);
  }
});
test('a socket let go says nothing more: the match on its late answer does not put the table back', async () => {
  const [a, b] = await world(12, { race: 3, think: 1000 }); mount(b, CODE); a.lag = 32_000; mount(a, CODE); await run(1000); delete a.lag; // the first answer of the server comes 32 s late; the phone lets that socket go at 15 to 18 s
  await run(30_000); const [first] = a.socks, n = a.live.now().official.n, was = a.laid; assert.deepEqual([a.socks.length, first.readyState, n > 0], [2, 2, true], 'the second one is in use, and the match is on');
  await run(3000); assert.equal(first.readyState, 3); assert.deepEqual([a.live.now().official.n >= n, a.laid], [true, was], `back from step ${n} to ${a.live.now().official.n}`); leave(a); leave(b);
});
test('with no connection the waiting screens say so, until the server answers', async () => {
  for (const [Server, hook] of [[Match, () => device.useNet(CODE)], [Queue, () => device.useQueue()]]) for (const net of ['off', 'mute']) {
    const [a] = await world(5, { Server }), words = () => a.slots[1].say; a.net = net; open(a, hook); await run(11_000); // slot 1: the state the screen draws
    assert.equal(words(), 'No connection. Trying again…', `${Server.name} ${net}`); a.net = 'ok'; await run(14_000); assert.equal(words(), '', `${Server.name} ${net}`); leave(a);
  }
});
test('a player who left while the socket still opened is not in the queue, nor in the match', async () => {
  for (const Server of [Queue, Match]) {
    const [a] = await world(4, { Server }); if (Server === Queue) open(a, () => device.useQueue()); else mount(a, CODE);
    await run(20); leave(a); await run(2000); assert.deepEqual([(await h.storage.list({ prefix: 'p:' })).size, (await server()).joined], [0, undefined], Server.name);
  }
  const [b] = await world(5, { Server: Queue }); open(b, () => device.useQueue()); await run(20); for (const f of b.heard) on(b, () => f('background')); await run(2000); assert.equal((await h.storage.list({ prefix: 'p:' })).size, 0, 'the app went to the background');
  for (const f of b.heard) on(b, () => f('active')); await run(2000); assert.equal((await h.storage.list({ prefix: 'p:' })).size, 1, 'and is back'); leave(b);
});
test('a shot played on a socket that was already dead stands: the table does not go back, and the server gets it', async () => {
  for (const [seed, seat] of [[6, 0], [7, 0], [8, 1], [9, 1]]) for (const gone of [0, 20_000]) { // the server hears of the lost socket at once, or late
    const ps = await world(seed, { race: 3 }), p = ps[seat], t0 = Date.now(); for (const x of ps) mount(x, CODE);
    await run(300_000, () => p.due && p.live.now().steps.length > 3 && (Date.now() - t0) % 15_000 < 9000); die(p, gone); // the next beat is later than the shot
    const was = p.laid, n = p.made.length; await run(4000); assert(p.made.length > n, 'played on the dead socket'); const shot = p.made[n];
    await run(40_000); const { log } = await server(); assert.deepEqual([log[shot.turn], p.laid], [shot, was], `seed ${seed}, ${gone} ms: the server has the shot, and no table was laid again`);
  }
});
test('found in the queue by an opponent whose phone was gone: the player is not left to wait with no word, and a late opponent still plays', async () => {
  const [a, b] = await world(10, { Server: Queue }); open(b, () => device.useQueue()); await run(20_000); die(b); open(a, () => device.useQueue()); await run(1000);
  assert.deepEqual([a.slots[1].phase, b.slots[1].phase], ['match', 'search'], 'paired with a dead socket'); leave(a); leave(b);
  const [c, d] = await world(11), late = (friend = false) => waited(c.slots[1], friend, Date.now()); mount(c, CODE); await run(30_000); assert(!late()); await run(31_000); assert(late()); assert(!late(true), 'a friend is waited for');
  c.net = 'off'; die(c, 0); await run(50_000); c.net = 'ok'; await run(5000); assert(c.socks.at(-1).readyState === 1 && !late(), 'the player was the one gone: nobody could come'); await run(46_000); assert(late());
  await sleep(c, 50_000); await run(50_500); assert(!late(), 'nor while the app was away'); await run(65_000); assert(late());
  mount(d, CODE); await run(1000); assert.deepEqual([c.live.now().seat, late()], [0, false]); leave(c); leave(d);
});
// Any trouble, at any moment of a match, on either phone or both: dead sockets, no network, sockets that hang, the app in
// the background for 1 s, 30 s or 10 min, the app killed and opened again, the server evicted or started again.
test('with any trouble both phones come back by themselves, and end with the server\'s table and result', async () => { for (let seed = +process.env.SEED || 1, last = +process.env.SEED || 16 * (+process.env.WIDE || 1); seed <= last; seed++) {
  const r = dice(seed), ps = await world(seed, { think: r.int(500, 6000), race: r.int(1, 3) }), net = (p, to, ms) => { p.net = to; at(ms, () => { p.net = 'ok'; }, null); };
  for (const p of ps) mount(p, CODE);
  const both = () => ps.every(p => p.live?.now().end), log = [`seed ${seed}`];
  for (let i = r.int(1, 8); i-- && !both();) {
    await run(r.int(100, 30_000), both); const p = r.of(ps), q = ps[1 - p.k], ms = r.of([500, 5000, 20_000, 45_000]);
    const way = r.of(['die', 'die late', 'hang', 'off', 'both off', 'sleep', 'both sleep', 'kill', 'restart', 'evict']); log.push(`${way} ${p.k}`);
    if (way === 'die') die(p, 0); if (way === 'die late') die(p); if (way === 'hang') { net(p, 'mute', ms); die(p, r.of([0, undefined])); } if (way === 'off') { net(p, 'off', ms); die(p, 0); }
    if (way === 'both off') for (const x of ps) { net(x, 'off', ms); die(x, r.int(0, 2000)); } if (way === 'sleep') await sleep(p, r.of([1000, 30_000, 600_000])); if (way === 'both sleep') { await sleep(p, r.of([1000, 30_000, 600_000])); if (!q.asleep) await sleep(q, r.of([1000, 30_000])); }
    if (way === 'kill' && !p.asleep) { const inside = !p.live.now().end && p.live.now().seat >= 0, again = Date.now() - p.back < 135_000; kill(p); // the quiet minute, and up to 75 s to the next write
      await run(r.int(500, 50_000)); if (!reopen(p)) { assert(!inside || again, `${log}: the app does not go back to its match`); mount(p, CODE); } } if (way === 'restart') restart(); if (way === 'evict') h.hibernate();
  }
  await run(660_000, () => ps.every(p => !p.asleep && p.net === 'ok')); await run(45_000); for (const p of ps) assert(p.live.now().up || p.live.now().stop, `${log}: phone ${p.k} is not back`);
  await run(7_200_000, both); await run(40_000); const s = await server(); // the last balls rest
  assert(s.end, `${log}: the match has no end`);
  for (const p of ps) { const n = p.live.now(); assert.deepEqual([n.end, hash(n.official), n.steps.length, n.shown, hash(p.t)], [s.end, hash(s.table), s.log.length, s.log.length, hash(s.table)], `${log}: phone ${p.k}`); leave(p); }
} });
// The iPhone app to 1.5.0 was stopped by the system half a second after a winner's results came up.
test('the winner\'s app killed on the results of a ranked match: the result and both ratings are in already, and the loser sees no leaver', async () => {
  for (const seed of [1, 2, 3]) {
    const ps = await world(seed), row = () => DB.db.prepare('SELECT winner, ended FROM matches WHERE code = ?').get(CODE), pts = k => DB.db.prepare('SELECT pts FROM ratings WHERE pid = ?').get(PIDS[k])?.pts;
    for (const p of ps) mount(p, CODE); await run(3_600_000, () => ps.some(p => p.live.now().end)); const { winner } = (await server()).end, [win, lose] = [ps[winner], ps[1 - winner]];
    const due = [row().winner, pts(0), pts(1)]; assert(ps.some(p => p.anim), 'the last shot still rolls'); assert.equal(due[0], winner, 'in D1 before the results card'); assert(due[1 + winner] > 1500 && due[2 - winner] < 1500, `rated: ${due}`);
    await run(40_000, () => !win.anim); await run(500); kill(win); await run(120_000);
    assert.deepEqual([lose.live.now().end, lose.live.now().clock, row().winner, pts(0), pts(1)], [{ winner, why: 'played' }, null, ...due], 'two minutes on'); leave(lose);
  }
});

test('the app killed in a live match goes back to it when it is opened again in time; not once it is over or left', async () => {
  const [a, b] = await world(12, { race: 3 }), left = p => on(p, device.liveLeft); mount(a, CODE); mount(b, CODE); await run(20_000);
  assert(b.live.now().steps.length > 1); kill(b); await run(50_000); assert.deepEqual(reopen(b), { code: CODE, ...FROM, steps: [] });
  await run(1000); assert.deepEqual([b.live.now().up, b.live.now().seat, (await server()).end], [true, 1, undefined], 'back inside the grace, the match not lost');
  await run(200_000); kill(b); await run(300_000); assert.equal(left(b), null, 'too late: the match was lost long ago'); mount(b, CODE); await run(2000);
  assert(b.live.now().end && a.live.now().end); kill(b); assert.equal(left(b), null, 'over'); leave(a); assert.equal(left(a), null);
  const [c, d] = await world(13); mount(c, CODE); await run(5000); kill(c); assert.equal(left(c), null, 'the opponent had not come: no match yet');
  mount(c, CODE); mount(d, CODE); await run(20_000); leave(c); assert.equal(left(c), null, 'left from the pause card'); leave(d);
  for (const bad of ['null', '[]', '{}', '{"code":7,"at":1}', `{"code":"../x","friend":true,"steps":[],"at":${Date.now()}}`, `{"code":"${CODE}","friend":true,"at":${Date.now()}}`, `{"code":"${CODE}","friend":true,"steps":[],"at":${Date.now() + 9e6}}`]) { c.disk.set('live.json', bad); assert.equal(left(c), null, bad); }
  const [e, f] = await world(14, { slow: 1 }); mount(e, CODE); mount(f, CODE); await run(20_000); assert(e.live.now().async && e.live.now().steps.length); kill(e); assert.equal(left(e), null, 'turn by turn: the Games list leads back to it'); leave(f);
});
test('the app dies again in the match it went back to: the next start is at Home; after a minute in it, it is a match as any other', async () => {
  for (const [ms, back] of [[1000, false], [50_000, false], [90_000, true]]) { // as it comes in, and as it plays on
    const [a, b] = await world(12, { race: 3, think: 5000 }); mount(a, CODE); mount(b, CODE); await run(20_000); kill(b); await run(2000); assert(reopen(b));
    await run(ms); assert(b.live.now().up && !b.live.now().end); kill(b); assert.equal(!!on(b, device.liveLeft), back, `${ms} ms in`); leave(a);
  }
});
test('the app killed after a shot on a dead network: the shot counts once it is opened again, and is not taken anew', async () => {
  for (const seed of [6, 7, 8, 9]) for (const ms of [1100, 8000]) { // as the balls roll, and as they rest
    const ps = await world(seed, { race: 3 }), p = ps[seed % 2], t0 = Date.now(); for (const x of ps) mount(x, CODE);
    await run(300_000, () => p.due && p.live.now().steps.length > 3 && (Date.now() - t0) % 15_000 < 3000); die(p); const n = p.made.length; await run(4000, () => p.made.length > n); const shot = p.made[n]; assert(shot, 'played on the dead socket');
    await run(ms); kill(p); await run(2000); assert(reopen(p)); await run(10_000); const { log } = await server(), at = p.live.now();
    assert.deepEqual([log[shot.turn], at.shown > shot.turn, hash(at.official)], [shot, true, hash((await server()).table)], `seed ${seed}, killed ${ms} ms after the shot`); for (const x of ps) leave(x);
  }
});

test('the app killed in the rematch of a ranked match: back in it, the match still says that it is not rated', async () => {
  const [a, b] = await world(12, { race: 3 }), app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8'), [, says] = app.match(/<Live key=\{route\.code\} (.*?) set=/);
  const fromApp = route => Object.fromEntries([...says.matchAll(/(\w+)=\{route\.(\w+)\}/g)].map(([, prop, k]) => [prop, route[k]])), draw = (p, props) => on(p, () => { it.i = 0; const m = Live(props); return m.type(m.props); });
  const first = { code: 'RANKED22', friend: false }; on(a, () => { device.liveLeft(); Object.assign(a, { slots: {}, ends: [], heard: new Set() }); it.i = 0; Live(first).props.onNext(CODE, true); }); // both asked for the rematch of a ranked match: Live goes to it
  let game = draw(a, first); mount(b, CODE); await run(20_000); game = draw(a, first); assert.deepEqual([game.type, game.props.again], ['Game', true], 'the rematch says so');
  kill(a); await run(2000); const left = on(a, device.liveLeft); assert.equal(left.code, CODE); const props = fromApp(left); a.slots = {}; a.ends = []; draw(a, props); await run(2000); game = draw(a, props);
  assert.deepEqual([game.type, game.props.again], ['Game', true], 'and after the app was killed in it'); leave(a); leave(b);
});

// What a live match pays, as GameScreen.tsx and useGameLoop.ts pay it: each of the player's shots is noted as it is ruled, and the end pays (payLive).
const vsOf = n => online(FROM.friend, foePts(n), FROM.stakes), payLive = p => s => { const n = p.live.now(), g = p.game, e = settle(g.won, { ...vsOf(n), won: s.winner === p.k, early: s.winner !== p.k && s.early, racks: g.score.current[p.k] }), got = money.awardLive(CODE, e.total); if (got) { g.end.current = e; g.paid.push(e); } };
function ruled(p, from, step, to) {
  const n = p.live.now(), g = p.game, s = step.call === undefined ? from.s : setCall(from.s, step.call), vs = vsOf(n), x = to.s, rec = step.t === 'shot' && newRec(step.shot);
  if (rec && s.turn === p.k) {
    const pre = from.B.map(b => ({ ...b })); if (step.at) placeCue(pre, ...step.at, s.hand);
    play(n.setup, from, step, (B, ev) => record(rec, ev, B, from.ids)); const c = potPay(s.phase === 'break' ? [] : candsFor(pre, from.ids, s), rec, s, x, g.won.run, vs, cueAt(n.setup, p.k).tipLimit);
    noteShot(g.won, c, fouled(x), s.phase === 'break' && x.phase === 'over' && x.winner === p.k, hustler(vs), x.phase === 'over' && x.winner !== p.k, x.phase !== 'over' && x.turn !== p.k);
  }
  g.score.current = to.score; if (x.phase === 'over' && x.winner !== -1) { rackOver(g.won, x.winner === p.k, hustler(vs)); if (to.score[x.winner] === n.setup.race && !g.end.current) payLive(p)(x); }
  if (x.phase === 'break') newRack(g.won);
}
const newGame = (p, won = newLedger()) => { p.game = { won, end: { current: null }, score: { current: [0, 0] }, paid: [], slots: {} }; };
const wallet = p => on(p, () => { money.reloadProfile(); return [money.profile().xp, money.profile().coins]; });
// The match screen as the app opens it on a match already on: its table, its ledger and the real useLiveMatch.ts on them.
function screen(p) { on(p, () => {
  money.reloadProfile(); const n = p.live.now(), ref = current => ({ current }), no = () => {}, store = { get: () => ({ aim: 0, power: 0 }), set: no, sub: () => no }, o = p.t, was = p.slots;
  if (!p.game) { newGame(p, n.won ?? undefined); p.game.score.current = [...o.score]; } const g = p.game; g.refs ??= { table: ref({ B: o.B, ids: o.ids, rules: o.s, rec: null }), score: g.score, moving: ref(false), lining: ref(false), stepping: ref(-1), pre: ref([]), wake: ref(no), apply: ref(no) };
  g.refs.moving.current = !!p.anim; p.slots = g.slots; it.i = 0; try { useLiveMatch({ ...g.refs, end: g.end, net: { ...p.live, net: n }, live: n.setup, seat: n.seat, game: 9, callAll: true, shot: store, tip: store, shut: () => true, shotOf: no, payLive: payLive(p), paint: no, redraw: no }); } finally { p.slots = was; }
}); }
let frames = []; globalThis.requestAnimationFrame = f => frames.push(f); globalThis.cancelAnimationFrame = () => {};
test('a match that ends while the app is closed or in the background pays once, and what it pays the player who stays', async () => {
  const seen = { won: 0, lost: 0, rolling: 0, before: 0 };
  for (const [seed, as] of [[3, undefined], [12, { friend: true, stakes: 3 }]]) { // a match from the queue, and one of a friend cup's later rounds
    const ps = await world(seed, { think: 1500, as }), t0 = Date.now(), last = [0, 0]; for (const p of ps) { newGame(p); mount(p, CODE); } // both stay
    await run(1_200_000, () => { for (const p of ps) if (p.anim && toPlay(p.t.s) === p.k) last[p.k] = Date.now() - t0 + p.anim.after.roll; return ps.every(p => p.game.paid.length); });
    const stayed = ps.map(wallet), paid = ps.map(p => p.game.paid.map(e => e.total)), over = Date.now() - t0, { winner } = (await server()).end; assert(ps.every(p => p.game.paid[0].shots.xp > 0), 'their pots pay too');
    for (const p of ps) { kill(p); assert.equal(on(p, device.liveLeft), null, 'closed on its results: the next start is at Home'); }
    for (const k of [0, 1]) for (const from of [last[k] + 100, over - 200]) for (const how of ['closed', 'background']) { // after the player's last shot, or as the last shot of the match rolls
      if (from > over || over - from > 50_000) continue; // the last shot was the player's; or away for so long that the match is lost
      const qs = await world(seed, { think: 1500, as }), p = qs[k], why = `seed ${seed}, phone ${k}, ${how} ${over - from} ms before the end`; for (const q of qs) { newGame(q); mount(q, CODE); }
      await run(from); screen(p); assert.deepEqual(p.game.paid, [], why); let file;
      if (how === 'background') { await sleep(p, over - from + 2000); await run(over - from + 60_000); } else { // in the background: what came meanwhile plays, or the table is laid
        kill(p); p.game = null; await run(over - from + 2000); file = p.disk.get('live.json'); assert(reopen(p), `${why}: the next start is at Home, with no pay`); await run(3000);
      }
      screen(p); assert.deepEqual([p.game.paid.map(e => e.total), wallet(p)], [paid[k], stayed[k]], why);
      die(p, 0); await run(20_000); screen(p); assert.deepEqual(wallet(p), stayed[k], `${why}: the result came again`);
      if (file) { kill(p); p.game = null; p.disk.set('live.json', file); assert(reopen(p)); await run(3000); screen(p); assert.deepEqual([p.game.paid, wallet(p)], [[], stayed[k]], `${why}: closed again before the file was gone`); }
      seen[winner === k ? 'won' : 'lost']++; seen[from === over - 200 ? 'rolling' : 'before']++; for (const q of qs) leave(q);
    }
  }
  for (const k in seen) assert(seen[k] > 1, `${k}: ${seen[k]} cases`);
});

// The table screen with its real frame loop (useGameLoop.ts) and its real useLiveMatch.ts, from the official table on, until every step is ruled as GameScreen.tsx apply rules it. Gives player k's ledger. late = the match state by the first render after that; each = told the table after each step: its hash, the ledger and who won each match it paid, with its score then.
function watch(n, k, pre = [], { late, each } = {}) { return on(ps[k], () => {
  const ref = current => ({ current }), no = () => {}, no2 = () => false, store = { get: () => ({ aim: 0, power: 0 }), set: no, sub: () => no }, was = it.cur.slots, o = onScreen(n), won = ref(structuredClone(n.won) ?? newLedger()), score = ref([...o.score]), end = ref(null), paid = [], payLive = s => { end.current = {}; paid.push([s.winner, ...score.current]); }, cue = cueAt(n.setup, k), vs = vsOf(n), { game, callAll, race } = n.setup, live = { rejoined: !!n.left, aimed: ref(no), now: () => n, feed: m => { if (m.t === 'shown') n = { ...n, shown: n.shown + 1 }; } };
  const x = { table: ref({ B: o.B.map(b => ({ ...b })), ids: [...o.ids], look: newLook(o.B), rules: o.s, rec: null, push: false }), moving: ref(false), lining: ref(false), stepping: ref(-1), pre: ref(pre), won, apply: ref(s => {
    const t = x.table.current; if (s.phase === 'over' && s.winner !== -1) { rackOver(won.current, s.winner === k, hustler(vs)); if (++score.current[s.winner] === race && !end.current) payLive(s); }
    if (s.phase === 'break') { x.table.current = laid(rackAt(n.setup, s, n.shown)); newRack(won.current); } else { for (const id of s.spot) spotBall(t.B, t.ids.indexOf(id)); if (s.hand) handCue(t.B, s.hand); Object.assign(t, { rules: s, rec: null, push: false }); }
    if (x.stepping.current >= 0) { x.stepping.current = -1; live.feed({ t: 'shown' }); each?.(seen()); }
  }) }, seen = () => { const { theirs, ...own } = structuredClone(won.current); return [stateHash(x.table.current.B, x.table.current.rules), own, [...paid]]; }; // theirs = the opponent's pots: no live match pays by them
  it.cur.slots = {}; it.i = 0; frames = []; try {
    const view = { land: true, s: 1, ox: 0, oy: 0, calm: true }, { wake } = useGameLoop({ ...x, view, where: [], map: ref(view), held: ref(false), paused: false, touch: ref(null), shot: store, tip: store, grab: ref(null), called: ref(0), given: ref({ at: 0, ids: [] }), peek: judge, drop: ref(no), at: ref(), les: ref({}), peeked: ref(false), aiCall: ref(-1), inPlay: ref({ stats: { aim: 4 }, cue }), snooker: ref(false), ended: ref(no), redraw: no, bot: no2, shut: () => true, struck: () => cue, foe: () => vs, mustCall: no2, dark: no2, tr: { k: { omen: {}, brake: {}, past: {} } }, rule: judge, stay: ref(null), own: 'house', lv: 1, S: false, vs: false, me: k });
    for (let f = 0, from = it.i, t = performance.now(); late || n.shown < n.steps.length; f++) { assert(f < 1e6, `step ${n.shown} never ruled`); if (!x.table.current.rec) { it.i = from; useLiveMatch({ ...x, wake, score, end, net: { ...live, net: n }, live: n.setup, seat: k, game, callAll, shot: store, tip: store, shut: () => true, shotOf: no, payLive, paint: no, redraw: no }); if (late) { n = late; late = null; } } for (const g of frames.splice(0)) g(t + f * 16); }
  } finally { it.cur.slots = was; } return seen()[1];
}); }
// A match with no server: these steps, then two players who go for pots.
function logOf(setup, seed, log = []) {
  const d = dice(seed); let t = begin(setup); const step = s => { const turn = log.length; t = play(setup, t, { ...s, turn }); return { ...s, turn }; };
  for (const s of log.splice(0)) log.push(step(s)); while (!matchOver(setup, t)) log.push(step(pot(t.s.phase === 'over' ? nextRack(setup, t) : t, d)));
  return { setup, steps: log, official: t, ranked: [1500, 1700], rated: null };
}
test('the pay so far, read from the server\'s steps, is what the table screen noted shot by shot', async () => {
  await world(); const eight = { game: 8, race: 1, callAll: true, seed: 60 }, low = { cue: 'house', power: 10, spin: 1, aim: 5 }, brk = speed => ({ t: 'shot', shot: { ang: 0, speed, a: 0, b: 0 } });
  for (const [why, n] of [['two racks of 9-ball or more', logOf({ game: 9, race: 2, callAll: true, seed: 4 }, 4)], ['8-ball, called', logOf({ ...eight, seed: 3 }, 3)], ['the 8 down on the break, the break taken again and a ball potted on it', logOf(eight, 1, [brk(12), { t: 'pick', i: 1 }, brk(9.7)])],
    ['a rack won on the break, then a pot with side spin on a cue of 1 Spin', logOf({ game: 9, race: 2, callAll: true, seed: 8, cues: [low, low] }, 1, [brk(12), brk(10), { t: 'shot', shot: { ang: -0.152, speed: 2.5, a: 0.2, b: 0 } }])]]) for (const k of [0, 1]) {
    const { net } = feed(start({}, { friend: false, steps: [] }), { t: 'sync', seat: k, log: n.steps, hash: stateHash(n.official.B, n.official.s), ...n.setup, ranked: n.ranked }); // the match gone back to
    assert.deepEqual(net.won, watch({ ...n, seat: k, shown: 0, official: begin(n.setup) }, k), `${why}, player ${k}`);
  }
});
test('a step of the opponent that comes before the screen has the table of the sync, and its ruling too, is played once: the table, the pay and the end are those of a player who stayed', async () => {
  await world(); const seen = { shot: 0, end: 0 };
  for (const setup of [{ game: 9, race: 2, callAll: true, seed: 4 }, { game: 8, race: 1, callAll: true, seed: 3 }]) for (const me of [0, 1]) {
    const n = logOf(setup, setup.seed), stayed = []; watch({ ...n, seat: me, shown: 0, official: begin(setup) }, me, [], { each: x => stayed.push(x) }); let t = begin(setup);
    for (const s of n.steps) {
      const k = s.turn, h = stateHash(t.B, t.s), theirs = toPlay(t.s) !== me; t = play(setup, t, s); if (!theirs) continue; const over = matchOver(setup, t), back = () => start({}, { friend: false, steps: [] });
      const sync = { t: 'sync', seat: me, log: n.steps.slice(0, k), hash: h, ...setup, ranked: n.ranked }, now = net => [sync, s, { t: 'turn', turn: k, stateHash: stateHash(t.B, t.s) }].reduce((net, m) => feed(net, m).net, net), { net } = feed(back(), { ...sync, log: [], hash: stateHash(begin(setup).B, begin(setup).s) });
      for (const [why, first, late] of [['before the first render', () => now(back())], ['before the first render, after two syncs', () => now(net)], ['before the render of a later sync', () => feed(back(), sync).net, now]].filter((_, i) => over || i === k % 3)) { // each way at the end, and in turn before it: a sync replays the whole log
        const from = first(); let at; watch(from, me, [], { late: late?.(from), each: x => { at = x; } }); assert.deepEqual(at, stayed[k], `${setup.game}-ball, player ${me}, step ${k} of ${n.steps.length} ${why}`);
      }
      seen[over ? 'end' : 'shot']++;
    }
  }
  assert(seen.shot > 20 && seen.end > 1, JSON.stringify(seen));
});
test('a shot kept from a dead network is struck again at the next start, and its pots are priced from the table it was struck on', async () => {
  let pots = 0; for (const seed of [3, 4, 10]) for (const old of [[], [{ x: 9, y: 9, on: true }]]) { // the first table of the screen, or one with an older shot's table still noted
    const ps = await world(seed, { race: 3, think: 5000 }), p = ps[seed % 2]; for (const x of ps) { newGame(x); mount(x, CODE); } await run(300_000, () => p.due && p.t.s.phase === 'play' && p.live.now().steps.length > 3); die(p); const n = p.made.length; await run(6000, () => p.made.length > n);
    await run(1100); kill(p); await run(2000); assert(reopen(p)); await run(1000, () => !!p.live.now().official); const now = p.live.now(), won = watch(now, p.k, old), step = now.steps.at(-1);
    newGame(p, structuredClone(now.won)); ruled(p, now.official, step, play(now.setup, now.official, step)); assert.deepEqual(won, p.game.won, `seed ${seed}, ${old.length ? 'an older table' : 'no table'} noted`); pots += won.own - now.won.own; for (const x of ps) leave(x);
  }
  assert(pots > 2, `${pots} pots`);
});
