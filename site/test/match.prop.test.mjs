// Run: npm test. A live match between two phones, with the app's own client (src/online/match.ts), a screen that plays the
// steps as useLiveMatch.ts does, and the real match server (worker.js Match) in between: any order of shots, messages held
// up, sockets dropped with and without a word, clocks run out, a server that slept, a database that is down, forged steps
// and a table that went wrong on one screen. A bounded search, not a proof.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { namespace } from './do.mjs';
import { Match } from '../worker.js';
import { d1 } from './d1.mjs';
import { dice } from '../../src/forall.mjs';
import { GOLDEN, GRACE_MS, parse, PROTOCOL, SHOT_MS } from '../../src/online/protocol.ts';
import { asking, next, start, step } from '../../src/online/match.ts';
import { begin, matchOver, play, stateHash } from '../../src/online/replay.ts';
import { legalSpot } from '../../src/rules/rules.ts';

const IDS = ['A'.repeat(26), 'B'.repeat(26)], PIDS = ['A'.repeat(12), 'B'.repeat(12)], OPEN = 1, hash = t => stateHash(t.B, t.s), toPlay = s => (s.phase === 'over' ? 1 - s.breaker : s.turn);
const real = d1(), DB = real.db; let down = false;
for (const k of [0, 1]) DB.prepare('INSERT INTO players (id, pid, name, band, terms, code, created_at) VALUES (?, ?, ?, ?, 1, ?, 0)').run(IDS[k], PIDS[k], ['Alice', 'Bob'][k], 'adult', 'AB'[k].repeat(8));
const env = { DB: { prepare: q => { if (down) throw Error('D1 down'); return real.prepare(q); }, batch: l => { if (down) throw Error('D1 down'); return real.batch(l); } } };

// A phone in seat k: the client's state, its socket, what it has sent and not arrived (up), and the screen: its table, the
// step on it now (anim) and the reset it has laid (device.ts useNet, useLiveMatch.ts).
function phone(k, h, code, d, tamper) {
  const p = { k, net: start({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id: IDS[k] }), ws: null, up: [], t: null, anim: null, reset: 0 };
  p.feed = m => { const r = step(p.net, m); p.net = r.net; if (p.ws) p.up.push(...r.send); p.look(); };
  p.look = () => {
    const n = p.net; if (!n.official) return;
    if (p.reset !== n.reset) { p.reset = n.reset; p.t = n.official; p.anim = null; }
    const s = next(n); if (s && !p.anim) try { p.anim = { turn: s.turn, after: play(n.setup, p.t, s) }; } catch {} // not on this table: the server sets it back
  };
  p.rest = () => { // the balls stop: ruled, and the table's hash told
    if (!p.anim) return; const { turn, after } = p.anim; p.anim = null; p.t = after;
    if (tamper && d.bool(0.1)) p.t = { ...after, B: after.B.map((b, i) => (i === 3 ? { ...b, x: b.x + 1e-9 } : b)) };
    p.feed({ t: 'shown', turn, hash: hash(p.t) });
  };
  p.free = () => !!p.net.official && p.net.up && !p.net.end && toPlay(p.t.s) === k && p.net.shown === p.net.steps.length && !matchOver(p.net.setup, p.t); // GameScreen bot()
  p.open = async () => { if (p.ws || p.net.stop) return; p.ws = await h.connect(`/api/match?m=${code}`); p.up = []; p.feed({ t: 'open' }); p.up.push(p.net.hello); };
  p.gone = c => { p.ws = null; p.up = []; p.feed({ t: 'closed', code: c }); };
  p.down = () => { // the next message in, else the server's close
    if (!p.ws) return; const m = p.ws.got.shift();
    if (m === undefined) { if (p.ws.readyState !== OPEN) p.gone(p.ws.closeCode); return; }
    if (m === 'pong') return p.feed({ t: 'pong' });
    const x = parse(JSON.parse(m)); assert(typeof x !== 'string', `the app cannot read the server's message: ${x} ${m}`); p.feed(x);
  };
  p.send = async () => { const m = p.up.shift(); if (m && p.ws?.readyState === OPEN) await p.ws.send(JSON.stringify(m)); return m; };
  return p;
}
// A step the player may take on their table: a pick, or a soft shot (a foul, mostly: three lose a rack of 9-ball).
function choice(p, d) {
  const s = p.t.s; if (s.choice) return { t: 'pick', i: d.int(0, s.choice.length - 1) };
  const over = s.phase === 'over', shot = { ang: d.next() * 6 - 3, speed: 0.2 + d.next(), a: 0, b: 0 }; let at;
  if (s.hand && !over && d.bool(0.7)) for (let i = 0; i < 9 && !at; i++) { const x = d.next() * 2.4, y = d.next() * 1.2; if (legalSpot(p.t.B, x, y, s.hand)) at = [x, y]; }
  return { t: 'shot', shot, ...(at && { at }), ...(!over && s.push && d.bool() && { push: true }) };
}

let codes = 0;
async function run(d, { tamper = false }) {
  const code = String(++codes).padStart(8, '0'), setup = { game: d.bool(0.7) ? 9 : 8, race: d.int(1, 2), callAll: d.bool(), seed: d.int(0, 1e9) };
  mock.timers.reset(); down = false; DB.exec('DELETE FROM matches');
  const ns = namespace({ mock }, Match, env), h = ns.get(code), T = Date.now();
  DB.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created, accepted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(code, ...PIDS, setup.game, setup.race, +setup.callAll, setup.seed, T, T);
  const ps = [0, 1].map(k => phone(k, h, code, d, tamper)), stale = [], log = [];
  const server = async () => ({ ...Object.fromEntries(await h.storage.get(['log', 'table', 'joined', 'end', 'shot', 'left', 'away', 'grace', 'next', 'ended'])), alarm: await h.storage.getAlarm() });
  const time = async ms => { for (; ms > 0; ms -= 15_000) { for (const p of ps) if (p.ws?.readyState === OPEN) await p.ws.send('ping'); await ns.advance(Math.min(ms, 15_000)); } };
  const ops = {
    play: async p => { if (p.free()) p.feed({ t: 'mine', step: choice(p, d) }); },
    tap: async p => { const n = p.net.steps.length; p.feed({ t: 'mine', step: choice(p, d) }); assert.equal(p.net.steps.length, n, 'a step taken with the socket down, or after the end'); },
    rest: async p => p.rest(), down: async p => p.down(), open: p => p.open(), send: p => p.send(),
    drop: async p => { if (p.ws) { const w = p.ws; if (d.bool()) { p.gone(1006); stale.push(w); } else { await w.drop(); w.got.length = 0; } } }, // dead with no word: the server hears of it later, or never
    late: async () => { await stale.shift()?.drop(); },
    time: () => time(d.of([1000, 1000, 5000, 20_000, 46_000])), sleep: async () => h.hibernate(),
    data: async () => { down = d.bool(0.3); },
    ask: async p => { if (p.ws && asking(p.net)) p.up.push(p.net.hello); },
    forge: async p => { if (p.ws && p.net.setup) p.up.push({ ...(d.bool() ? { t: 'pick', i: 0 } : { t: 'shot', shot: { ang: 1, speed: 0.3, a: 0, b: 0 } }), turn: Math.max(0, p.net.steps.length + d.int(-1, 1)) }); },
    concede: async p => { if (d.bool(0.05)) p.feed({ t: 'concede' }); },
    rematch: async p => { if (p.net.end) p.feed({ t: 'rematch' }); },
  };
  const can = { play: p => p.free(), tap: p => p.net.official && (!p.net.up || p.net.end), rest: p => p.anim, send: p => p.ws && p.up.length, down: p => p.ws && (p.ws.got.length || p.ws.readyState !== OPEN), open: p => !p.ws && !p.net.stop, drop: p => p.ws && d.bool(trouble), late: () => stale.length && d.bool(trouble), rematch: p => p.net.end, ask: p => p.ws && asking(p.net) };
  const names = ['play', 'play', 'tap', 'rest', 'rest', 'rest', 'send', 'send', 'send', 'send', 'down', 'down', 'down', 'down', 'down', 'open', 'open', 'drop', 'late', 'time', 'sleep', 'data', 'ask', 'concede', 'rematch', ...(tamper ? ['forge'] : [])];
  const check = (p, was) => {
    const n = p.net, k = n.official?.n ?? 0;
    assert.equal(n.setup === null, n.official === null, 'the setup and the official table come together'); assert.equal(n.seat < 0, n.official === null, 'and the seat');
    assert(n.official ? n.ruled.length === k && k <= n.steps.length && n.shown <= n.steps.length : !n.steps.length, 'the steps known, ruled and shown');
    const off = x => x.local.filter((l, i) => l && x.ruled[i] && l !== x.ruled[i]).length; assert(off(n) <= off(was) || n.reset > was.reset, 'a table on the screen that is not the server\'s, and stays');
    assert(!was.end || (n.end && n.end.winner === was.end.winner), 'the end changed'); assert(!was.next || n.next === was.next, 'the rematch changed');
    assert(n.error !== 'version', 'a phone told to update');
  };
  const trouble = d.of([0.03, 0.2, 1]); // how much goes wrong
  try {
    let before = await server(), at = Date.now();
    for (let i = 0; i < 160; i++) { const bad = d.bool(trouble);
      const p = d.of(ps), op = d.of(names.filter(x => (can[x] ? can[x](p) : bad)));
      if (!op) continue;
      const was = ps.map(q => q.net), m = p.up[0]; log.push(`${p.k} ${op}${op === 'send' ? ` ${m?.t}` : ''}${op === 'down' ? ` ${p.ws?.got[0]?.slice(0, 40)}` : ''}`); await ops[op](p);
      ps.forEach((q, j) => check(q, was[j]));
      const s = await server(), now = Date.now(), n0 = before.log?.length ?? 0, n = s.log?.length ?? 0, here = [0, 1].map(k => h.obj.here?.(k));
      assert.deepEqual(s.log?.slice(0, n0) ?? [], before.log ?? [], 'the server\'s log is only added to'); if (s.table) assert.equal(s.table.n, n, 'the table is the log\'s');
      if (n > n0 && op === 'send') assert.equal(toPlay(before.table.s), p.k, 'a step of a player whose turn it is not');
      if (before.end) assert.deepEqual([s.end, n], [before.end, n0], 'a match over goes on');
      const on = !s.end && s.joined?.[0] && s.joined?.[1], grace = (x, k, t) => (x.away?.[k] ? x.away[k] - t : x.grace?.[k] ?? GRACE_MS), left = (x, t) => (x.shot ? x.shot - t : x.left || null), a = left(s, now), b = left(before, at);
      for (const k of [0, 1]) {
        if (!s.end) assert(grace(s, k, now) >= 0 && grace(s, k, now) <= grace(before, k, at), 'coming back buys grace');
        if (on) assert.equal(!!s.away?.[k], !here[k] && here[1 - k], 'the grace of a player who is gone, their friend there, and of no other, runs');
        assert((h.obj.seated?.() ?? []).filter(w => w.readyState === OPEN && w.deserializeAttachment().seat === k).length <= 1, 'two sockets in one seat');
      }
      assert(!(s.shot && s.left), 'a clock that runs and is stopped'); if (a) assert(a <= SHOT_MS + (s.table.roll ?? 0), 'a clock too long');
      if (n === n0 && a && b) assert(a <= b, 'the clock of a step went back');
      if (on && s.shot) assert(here[toPlay(s.table.s)], 'the clock runs on a player who is gone');
      if (on && here.some(Boolean)) assert(s.alarm !== null, 'a match on, someone there, and no clock runs');
      if (s.end && !s.ended) assert(s.alarm !== null, 'a result not written, and no try to come');
      before = s; at = now;
    }
    // The trouble ends: both are back, every message arrives and every table rests.
    log.push('all well'); down = false; await time(11_000); // a result the database did not take goes in now
    for (let i = 0, quiet = 0; quiet < 2; i++) {
      assert(i < 60, 'the two never come to rest'); quiet++;
      for (const p of ps) {
        const n = p.net; await p.open(); while (p.up.length) await p.send(); while (p.ws?.got.length || (p.ws && p.ws.readyState !== OPEN)) p.down(); p.rest();
        if (p.net !== n || p.up.length) quiet = 0;
      }
    }
    const s = await server(), row = DB.prepare('SELECT * FROM matches WHERE code = ?').get(code);
    let t = begin(ps[0].net.setup ?? { ...setup, cues: undefined }); if (s.log) for (const x of s.log) t = play(ps.find(p => p.net.setup).net.setup, t, x);
    if (s.log) assert.equal(hash(t), hash(s.table), 'the log does not play to the server\'s table');
    for (const p of ps) {
      if (p.net.stop) { assert(tamper && s.end, `closed for good: ${p.net.say}`); continue; }
      const past = s.end && p.net.steps.length > s.log.length; // the player's own last step, made before they heard of the end: it stays on their screen
      assert(p.net.up, 'no sync'); assert.deepEqual([p.net.steps.slice(0, past ? s.log.length : undefined), hash(p.net.official), past || hash(p.t)], [s.log, hash(s.table), past || hash(s.table)], `phone ${p.k} is not in step with the server`);
      assert.deepEqual(p.net.end ?? undefined, s.end, 'the end is not the server\'s'); assert.equal(p.net.next, s.next ?? '', 'the rematch is not the server\'s');
    }
    if (s.end) assert.equal(row.winner, s.end.winner, 'the result is not in the database'); else assert.equal(ps.filter(p => p.free()).length, 1, 'no one, or both, can play');
    assert(DB.prepare('SELECT COUNT(*) AS n FROM matches').get().n <= 1 + !!s.next, 'more than one rematch');
    return { n: s.log?.length ?? 0, why: s.end?.why ?? 'on' };
  } catch (e) { e.message += `\n    ${log.slice(-45).join('\n    ')}`; throw e; }
}
async function search(runs, how) {
  const only = +process.env.SEED, end = only || runs * +(process.env.WIDE ?? 1), seen = {};
  for (let s = only || 1; s <= end; s++) try { const r = await run(dice(s), how); seen[r.why] = (seen[r.why] ?? 0) + 1; seen.n = Math.max(seen.n ?? 0, r.n); } catch (e) { e.message = `seed ${s}: ${e.message}`; throw e; }
  mock.timers.reset(); if (process.env.WIDE) console.log(seen);
}
test('a live match: one log, one result, no time bought, and both phones end on the server\'s table', () => search(40, {}));
test('the same with forged steps, and a table that goes wrong on a screen', () => search(40, { tamper: true }));
