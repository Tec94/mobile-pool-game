// Run: npm test. Two phones in a live match, with the app's own socket hook (device.ts useNet) and the real match server
// (site/worker.js Match) on one clock that the test moves, and the network between them broken: a phone changes networks
// (its socket dies and nobody says so), a new socket that never opens, no network, an app in the background, an app that
// was killed, a server that restarts. React, React Native and the account are faked. match.prop.test.mjs has the same
// server with the messages in any order; here the timers, the sockets and the words on the screen are under test.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { mock, test } from 'node:test';
import { dice } from '../forall.mjs';
import { disk } from '../phone.mjs';
import { d1 } from '../../site/test/d1.mjs';
import { namespace } from '../../site/test/do.mjs';
import { next } from './match.ts';
import { matchOver, play, stateHash } from './replay.ts';

const it = globalThis.__net = {}, url = js => ({ url: `data:text/javascript,${encodeURIComponent(`const it = globalThis.__net; ${js}`)}`, shortCircuit: true });
const FAKES = { 'react-native': "export const Platform = { OS: 'ios' }, AppState = { addEventListener: (_, f) => { const p = it.cur; p.heard.add(f); return { remove: () => p.heard.delete(f) }; } };",
  react: 'const one = v => { const k = it.i++; if (!(k in it.cur.slots)) it.cur.slots[k] = v(); return k; }; export const useState = v => { const s = it.cur.slots, k = one(() => (typeof v === "function" ? v() : v)); return [s[k], x => { s[k] = x; }]; }, useRef = v => it.cur.slots[one(() => ({ current: v }))], useEffect = f => { it.cur.ends.push(f()); };',
  '../account/device': "export const BASE = 'https://do.test', cloud = { account: () => ({ id: it.cur.id }), heard: () => {} };" };
registerHooks({ resolve: (s, c, go) => (FAKES[s] ? url(FAKES[s]) : go(s, c)) });
const { Match, Queue } = await import('../../site/worker.js'), device = await import('./device.ts');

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
// The app's end of a socket. p.net: ok, off (a connect fails at once) or mute (nothing comes back, and nobody says so). p.hand: a handshake this slow.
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
  close() { const was = this.readyState; if (was > 1) return; this.readyState = 2; if (was && !this.dead) { at(LAG, () => this.end.close(), null); at(LAG * 2, () => this.shut(1000)); } } // a dead one's close can take minutes
  shut(code) { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.({ code }); }
  // What the server sent, LAG later and in order; then its close.
  take() {
    if (!this.end || this.dead || this.readyState > 1) return;
    const late = f => { this.inAt = Math.max(this.inAt, Date.now() + LAG); at(this.inAt - Date.now(), () => { if (!this.dead && this.readyState === 1) f(); }, this.p); };
    for (const m of this.end.got.splice(0)) late(() => this.onmessage?.({ data: m }));
    if (this.end.readyState !== OPEN && !this.told) { this.told = true; late(() => this.shut(this.end.closeCode)); }
  }
};
async function pump() { for (const p of ps) { for (const s of p.socks) s.take(); if (p.live?.now && !p.asleep) on(p, () => look(p)); } await idle(); }

// The app opens on the match: Live's Match, and its table as useLiveMatch.ts plays it (match.prop.test.mjs look and rest).
const open = (p, hook) => on(p, () => { Object.assign(p, { slots: {}, ends: [], heard: new Set(), t: null, anim: null, reset: 0, due: 0 }); it.i = 0; p.live = hook(); }), mount = (p, code) => open(p, () => device.useNet(code));
const leave = p => on(p, () => { p.ends.forEach(f => f?.()); p.live = null; });
const free = p => { const n = p.live.now(); return !!n.official && !!p.t && n.up && !n.end && !p.anim && toPlay(p.t.s) === p.k && n.shown === n.steps.length && !matchOver(n.setup, p.t); };
function look(p) {
  const n = p.live.now(); if (!n.official) return;
  if (p.reset !== n.reset) { p.reset = n.reset; p.t = n.official; p.anim = null; p.laid++; }
  const s = next(n);
  if (s && !p.anim) { const a = p.anim = { turn: s.turn, after: play(n.setup, p.t, s) }; at(a.after.roll, () => { if (p.anim !== a) return; p.anim = null; p.t = a.after; p.live.feed({ t: 'shown', turn: a.turn, hash: hash(p.t) }); }); }
  if (!p.due && free(p)) p.due = at(p.think, () => { p.due = 0; if (free(p)) shoot(p); });
}
function shoot(p) {
  const d = p.dice, s = p.t.s, step = s.choice ? { t: 'pick', i: d.int(0, s.choice.length - 1) } : { t: 'shot', shot: { ang: d.next() * 6 - 3, speed: 0.2 + d.next(), a: 0, b: 0 } };
  p.made.push({ ...step, turn: p.live.now().steps.length }); p.live.feed({ t: 'mine', step });
}
const DB = d1();
async function world(seed = 1, { think = 2000, game = 9, Server = Match } = {}) {
  mock.timers.reset(); jobs = []; ps = []; DB.db.exec('DELETE FROM matches; DELETE FROM players');
  ns = namespace({ mock }, Server, { DB, RC_SECRET: 'off' }); h = ns.get(CODE);
  ps = [0, 1].map(k => ({ k, id: IDS[k], net: 'ok', asleep: false, disk: new Map(), socks: [], heard: new Set(), made: [], laid: 0, think, dice: dice(seed * 2 + k), live: null }));
  for (const k of [0, 1]) DB.db.prepare('INSERT INTO players (id, pid, name, band, terms, code, created_at) VALUES (?, ?, ?, ?, 1, ?, 0)').run(IDS[k], PIDS[k], ['Alice', 'Bob'][k], 'adult', 'AB'[k].repeat(8));
  DB.db.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created, accepted, ranked) VALUES (?, ?, ?, ?, 1, 1, ?, ?, ?, 1)').run(CODE, ...PIDS, game, seed, Date.now(), Date.now());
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
test('a player who left while the socket still opened is not in the queue, nor in the match', async () => {
  for (const Server of [Queue, Match]) {
    const [a] = await world(4, { Server }); if (Server === Queue) open(a, () => device.useQueue()); else mount(a, CODE);
    await run(20); leave(a); await run(2000); assert.deepEqual([(await h.storage.list({ prefix: 'p:' })).size, (await server()).joined], [0, undefined], Server.name);
  }
  const [b] = await world(5, { Server: Queue }); open(b, () => device.useQueue()); await run(20); for (const f of b.heard) on(b, () => f('background')); await run(2000); assert.equal((await h.storage.list({ prefix: 'p:' })).size, 0, 'the app went to the background');
  for (const f of b.heard) on(b, () => f('active')); await run(2000); assert.equal((await h.storage.list({ prefix: 'p:' })).size, 1, 'and is back'); leave(b);
});
