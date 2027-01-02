// Run: npm test. Phones that share an account, with the app's own sync (src/account/sync.ts, account.ts) and the real server
// code (worker.js, its SQL on SQLite) in between: any order of plays, menus, pushes, pulls, links, app kills, files that cannot
// be written, calls that never arrive and answers that never come back. A bounded search, not a proof.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILES } from '../../src/account/account.ts';
import { PUSH_MS, syncer } from '../../src/account/sync.ts';
import { dice, forAll } from '../../src/forall.mjs';
import worker from '../worker.js';
import { d1 } from './d1.mjs';

let clock = Date.now(); Date.now = () => ++clock; // every look at the clock is later
const open = { limit: async () => ({ success: true }) }, DB = d1(), env = { DB, SAVES: open, CREATE: open, REDEEM: open };
const tick = () => new Promise(r => setImmediate(r)), has = t => typeof t === 'string', xp = t => (has(t) ? JSON.parse(t).xp : 0), pieces = t => (has(t) ? JSON.parse(t).pieces?.house ?? 0 : 0);
const row = DB.db.prepare('SELECT rev, data FROM saves WHERE id = ?'), server = id => { const r = row.get(id); return r && { rev: r.rev, data: JSON.parse(r.data) }; };

// A phone: its files, the app over them (start: a new one over the same files after a kill) and the calls it has out.
function phone(d, start) {
  const p = { disk: { ...start }, full: false, out: [], timers: [], menu: false, n: 0 };
  p.start = () => {
    p.dead?.(); let live = true; p.out = []; p.timers = []; p.menu = false; p.dead = () => { live = false; };
    p.c = syncer({
      load: n => (n in p.disk ? p.disk[n] : null), random: n => Uint8Array.from({ length: n }, () => d.int(0, 255)), reload: () => {}, base: '',
      save: (n, o) => live && !(p.full && d.bool(0.5)) && ((p.disk[n] = JSON.stringify(o)), true), drop: n => live && !(p.full && d.bool(0.5)) && (delete p.disk[n], true),
      after: (f, ms) => (p.timers.push({ f, ms }), p.timers.at(-1)), cancel: t => { p.timers = p.timers.filter(x => x !== t); },
      fetch: (path, init) => new Promise((ok, no) => p.out.push({ path, init, ok, no })),
    });
    p.c.account();
  };
  p.start();
  return p;
}
// The oldest call out of a phone meets the network: 'ok', 'lost' (it never arrives) or 'mute' (the server did it, the answer is lost).
async function net(p, fate) {
  const { path, init, ok, no } = p.out.shift();
  if (fate !== 'lost') { const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: init.method, headers: init.headers, body: init.body }), env), body = await r.json(); assert(r.status < 500, `${path} ${r.status}`); if (fate === 'ok') ok({ status: r.status, json: async () => body }); }
  if (fate !== 'ok') no(Error('offline'));
  await tick();
}
const timer = async p => { const t = p.timers.filter(x => x.ms === PUSH_MS); p.timers = p.timers.filter(x => !t.includes(x)); t.forEach(x => x.f()); await tick(); };
const menu = async (p, on) => { p.menu = on; p.c.onMenu(on); await tick(); };
// A call the player tapped for, to its end, each of its calls with a fate of its own.
async function tap(p, f, fate) { let done = false; const r = f().finally(() => { done = true; }); for (await tick(); !done;) { if (p.out.length) await net(p, fate()); else await tick(); } return r; }
// A play: more XP, the same in the scenarios (so a bundle put together from two shows), and a cue piece.
function play(p) {
  if (p.disk.profile === undefined && 'profile' in p.disk) return 0;
  const n = xp(p.disk.profile) + p.gain, s = JSON.parse(p.disk.stash ?? JSON.stringify({ wait: p.c.account().sync }));
  Object.assign(p.disk, { profile: JSON.stringify({ xp: n }), scenarios: JSON.stringify({ xp: n }), stash: JSON.stringify({ ...s, pieces: { house: (s.pieces?.house ?? 0) + 1 } }) });
  p.c.stale(); return 1;
}
// A change with no XP, as a cue bought: a tie with the server's copy.
function spend(p) { if (!has(p.disk.profile)) return; p.disk.daily = JSON.stringify({ n: ++p.n }); p.c.stale(); }
// The most XP anyone holds of an account: the server, or a phone on it whose profile can be read.
const held = (ps, id) => Math.max(xp(server(id)?.data.profile), ...ps.filter(p => p.c.account().id === id).map(p => xp(p.disk.profile)));

async function run(d, { full = false, damage = false, forget = false }) {
  DB.db.exec('DELETE FROM saves; DELETE FROM codes; DELETE FROM deleted');
  const ps = Array.from({ length: d.int(2, 3) }, () => phone(d, d.bool() ? { learn: '[1]' } : {})), log = []; let made = 0, hurt = false;
  let good = true; const fate = () => (good ? 'ok' : d.of(['ok', 'ok', 'ok', 'lost', 'mute'])), ids = () => [...new Set(ps.map(p => p.c.account().id))], gone = new Set(), shared = new Set();
  const ops = {
    play: p => { p.gain = d.int(1, 9); made += play(p); },
    spend, menu: p => menu(p, d.bool(0.7)), timer, net: p => p.out.length && net(p, fate()), wake: async p => { p.c.wake(); await tick(); },
    kill: async p => { p.start(); await menu(p, d.bool()); p.c.wake(); await tick(); },
    link: async (p, from = d.of(ps)) => {
      if (from === p || p.menu === false || p.out.length || from.out.length) return;
      gone.delete(from.c.account().id); // the tap may bring a deleted account back
      const code = await tap(from, () => from.c.link(), fate); if (!code.code) return;
      const id = await tap(p, () => p.c.redeem(code.code), fate); if (id.length !== 26) return;
      if (id === p.c.account().id) return; // on it already: the player would be asked, and say no
      const f = await tap(p, () => p.c.load(id), fate); if (d.bool(0.3)) ops.play(from); if (d.bool(0.3)) await timer(p); // the player thinks about it: a push of the old account may be out
      if (full && d.bool(0.3)) p.full = true; if (f.id) p.c.adopt(f);
    },
    ...(full && { full: p => { p.full = !p.full; } }),
    ...(damage && { damage: p => { if (!has(p.disk.profile)) return; hurt = true; p.disk.profile = undefined; p.start(); }, again: p => again(p) }),
    ...(forget && { forget: async p => { if (p.out.length) return; const { id } = p.c.account(); if ((await tap(p, () => p.c.forget(), fate)) === true || !server(id)) gone.add(id); } }),
  };
  const again = p => { if ('profile' in p.disk && p.disk.profile === undefined) { p.disk.profile = '{"xp":0}'; p.c.stale(); } };
  // A stash not made yet, or still waiting for the first answer, may change with that answer.
  const waits = t => !t || JSON.parse(t).wait;
  const state = () => { log[log.length - 1] += ` -> ${ps.map(q => JSON.stringify([q.c.account(), q.disk.profile, q.disk.scenarios, q.disk.stash, q.disk.daily])).join(' | ')} | server ${ids().map(id => JSON.stringify(server(id)))}`; };
  const names = Object.keys(ops);
  try {
    for (const p of ps) { await menu(p, true); if (d.bool(0.7)) ops.play(p); }
    for (const p of ps.slice(1)) if (d.bool(0.8)) await ops.link(p, ps[0]);
    good = false; for (const p of ps) if (p.c.account().sync) shared.add(p.c.account().id);
    for (let i = d.int(1, Math.min(60, d.seed)); i--;) {
      const p = d.of(ps), op = d.of([...names, 'play', 'timer', 'net', 'net', 'net', 'menu']), was = new Map(ids().map(id => [id, held(ps, id)])), rows = new Map(ids().map(id => [id, xp(server(id)?.data.profile)])), own = p.c.account().id, before = ps.map(q => [q.c.account().id, { ...q.disk }]), learnt = new Map(ids().map(id => [id, server(id)?.data.learn]));
      log.push(`${ps.indexOf(p)} ${op}`); await ops[op](p);
      state();
      for (const [id, n] of was) {
        if (op !== 'damage' && !(id === own && p.c.account().id !== own)) assert(held(ps, id) >= n, `the most XP of an account fell from ${n} to ${held(ps, id)}`);
        if (server(id)) assert(xp(server(id).data.profile) >= rows.get(id), 'the server took less XP than it had'); else if (!forget) assert(!rows.get(id), 'the server dropped a save');
        const s = server(id); if (s && !hurt) assert.equal(xp(s.data.scenarios), xp(s.data.profile), 'a save on the server mixed from two phones');
      }
      for (const [i, [id, disk]] of before.entries()) {
        const q = ps[i], moved = q.c.account().id !== id, alone = ps.every(x => x === q || x.c.account().id !== id && !shared.has(id));
        if ('profile' in disk && disk.profile === undefined && op !== 'again') assert('profile' in q.disk && q.disk.profile === undefined, 'a damaged file written over with no Start again');
        if (!moved && disk.learn) assert(q.disk.learn, 'a file here wiped by one the account does not have');
        if (!moved && alone && !hurt && op !== 'link' && (q !== p || !['play', 'spend'].includes(op))) for (const f of FILES) if (!(f === 'stash' && waits(disk.stash))) assert.equal(q.disk[f], disk[f], `the only phone of an account, and its ${f} changed by itself`);
        if (moved) shared.add(q.c.account().id);
      }
      for (const [id, t] of learnt) if (t && server(id)) assert(server(id).data.learn, 'a file on the server wiped by a phone without it');
      for (const id of gone) assert(!server(id), 'a deleted account came back with no tap');
      for (const q of ps) assert(pieces(q.disk.stash) <= made, 'a cue piece paid twice');
    }
    // The trouble ends: every phone comes to the menu with its network and its disk back.
    log.push('all well'); const most = new Map();
    for (const p of ps) { p.full = false; again(p); if (full) { p.gain = 1; made += play(p); } } // a change whose mark could not be saved goes with the next one
    for (const id of ids()) most.set(id, held(ps.filter(p => p.c.account().sync), id));
    for (let k = 0; k < 6; k++) for (const p of ps) {
      if (d.bool()) { await menu(p, false); p.c.wake(); await menu(p, true); } else { await menu(p, true); if (k < 3) p.c.stale(); else p.c.wake(); await tick(); } // a pull put off by a table, a push first, or a pull
      for (let n = 0; n < 9 && (p.out.length || p.timers.length); n++) { while (p.out.length) await net(p, 'ok'); await timer(p); }
      log.push(`${ps.indexOf(p)} well`); state(); assert(!p.c.account().sync || !p.c.account().dirty || p.c.stuck(), 'a save not on the server, and nothing left to send it');
    }
    for (const p of ps) {
      const a = p.c.account(), s = server(a.id); if (!a.sync || (!s && forget && !a.dirty)) continue; // a clean phone hears of the deletion at its next save
      assert(s, 'a linked phone, and no save on the server'); assert.deepEqual([a.dirty, a.rev, p.c.stuck()], [false, s.rev, null], 'not in step with the server');
      for (const f of FILES) if (s.data[f] !== null) assert.equal(p.disk[f], s.data[f], `${f} here is not the server's`); // none there: the phone keeps its own, for its next push
      assert(xp(p.disk.profile) >= most.get(a.id), 'the save with the most XP did not win'); // more: a push still out when its phone moved to another account
    }
  } catch (e) { e.message += `\n${log.join('\n')}`; e.message = e.message.replace(/,"diamonds":0.*?"casesPaid":-1/g, ''); throw e; }
  return ps.filter(p => p.c.account().sync).length > 1;
}
// forAll's own loop is not async: the same here, a failure names its seed.
async function search(runs, how) { runs *= +(process.env.WIDE ?? 1); const only = +process.env.SEED; for (let s = only || 1; s <= (only || runs); s++) try { await run(dice(s), how); } catch (e) { e.message = `seed ${s}: ${e.message}`; throw e; } }

test('phones on one account: the most progress is never lost, no save is mixed from two, and all end the same', async () => { await search(400, {}); });
test('the same with a damaged profile, and Start again', async () => { await search(400, { damage: true }); });
test('the same with deleted accounts: no phone brings one back by itself', async () => { await search(400, { forget: true }); });
test('the same with files that cannot be written', async () => { await search(400, { full: true }); });
