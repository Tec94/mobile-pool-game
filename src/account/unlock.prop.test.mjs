// Run: npm test. The unlock over any order of purchases, refunds, launches, lost answers and clock changes, against a
// stand-in for RevenueCat that knows what was really bought: a payer is never locked out, and nothing opens for free.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dice, forAll } from '../forall.mjs';
import { ENTITLEMENT, FIRST_FREE_BUILD, PASS, passEnd, unlocker, WEEK } from './unlock.ts';

const T = Date.UTC(2026, 11, 24), DAY = 864e5;
test('the week pass: 7 days for each one bought, whatever the order they are listed in, and never less for one more', () => forAll(2000, d => {
  const at = d.many(6, () => T + d.int(0, 30) * DAY + d.int(0, 1) * d.int(0, DAY)), info = l => ({ nonSubscriptionTransactions: l.map(t => ({ productIdentifier: d.of([PASS, `${PASS}:buy`]), purchaseDate: new Date(t).toISOString() })) });
  const end = passEnd(info(at)); // by its meaning: each pass opens 7 days from its purchase, or from the end of the ones before
  assert.equal(passEnd(info([...at].sort(() => d.next() - 0.5))), end, 'the order counts');
  let open = 0, to = 0; for (const t of [...at].sort((a, b) => a - b)) { open += WEEK; to = Math.max(t, to) + WEEK; } assert.equal(end, to);
  let total = 0, last = 0; for (const t of [...at].sort((a, b) => a - b)) { const e = passEnd(info(at.filter(x => x <= t))); total += e - Math.max(last, t); last = e; } if (new Set(at).size === at.length) assert.equal(total, open, 'a paid day lost');
  const more = passEnd(info([...at, T + d.int(0, 40) * DAY])); assert(more >= end + (at.length ? 0 : WEEK) && more >= T + WEEK, 'one more pass ends sooner');
}));

// One player: the store's truth, the phone's account.json, and the app over it (start = a launch).
async function play(d) {
  const ios = d.bool(), paid = ios && d.bool(0.3), old = d.bool(0.4), truth = { full: false, passes: [] }, real = { t: T }; // paid = bought the paid app; old = a save from before
  const s = { a: { v: 1, id: 'A'.repeat(26), full: false, rev: 0, dirty: true, sync: false }, net: d.bool(0.7), skew: 0, disk: true, heard: false };
  const info = () => ({ entitlements: { active: truth.full ? { [ENTITLEMENT]: {} } : {} }, originalApplicationVersion: s.receipt ? (paid ? String(FIRST_FREE_BUILD - 1) : String(FIRST_FREE_BUILD)) : null, nonSubscriptionTransactions: truth.passes.map(t => ({ productIdentifier: PASS, purchaseDate: new Date(t).toISOString() })), requestDate: new Date(real.t).toISOString() });
  const ask = f => async (...a) => { if (!s.net) throw Object.assign(Error('offline'), { code: '10' }); f?.(...a); s.heard = true; s.said = info(); return s.said; };
  const sdk = { configure() {}, listen: f => { s.push = f; }, info: ask(), fresh: async () => { const was = s.stale; s.stale = null; if (was && s.net) { s.heard = false; return was; } return ask()(); }, restore: ask(() => { s.receipt = true; }), logIn: ask(), sync: ask(() => { s.receipt = true; }), offer: ask(), buy: ask(what => { if (what === 'pass') truth.passes.push(real.t); else truth.full = true; }) };
  let u; const launch = async () => { s.gone = false; u = unlocker({ key: 'k', ios, store: true, sdk, acc: () => s.a, keep: a => (s.disk ? ((s.a = a), true) : false), push() {}, played: () => old, now: () => real.t + s.skew }); u.start(); await tick(); };
  const tick = () => new Promise(r => setImmediate(r)), log = [];
  const owns = () => truth.full || paid, passed = () => real.t < passEnd(info());
  await launch();
  try {
    for (let i = 0; i < 40; i++) {
      const op = d.of(['launch', 'launch', 'net', 'time', 'time', 'skew', 'buy', 'pass', 'refund', 'push', 'restore', 'disk', 'gift']); log.push(op); s.heard = false;
      if (op === 'launch') await launch();
      if (op === 'net') s.net = d.bool(); if (op === 'disk') s.disk = d.bool(0.7);
      if (op === 'time') real.t += d.of([1000, DAY / 2, DAY, 3 * DAY]); if (op === 'skew') s.skew = d.of([0, 0, -20 * DAY, 9 * DAY]);
      if (op === 'buy' && !truth.full) { const r = await u.buy('life'); assert.equal(r, s.net ? 'done' : 'fail'); if (s.net) assert(u.full(), 'paid, and locked'); }
      if (op === 'pass' && !owns()) { const r = await u.buy('pass'); assert(['charged', 'fail', 'done'].includes(r)); if (s.net && s.skew <= 0) assert(u.full(), 'a pass paid, and locked'); }
      if (op === 'refund' && d.bool(0.4)) { truth.full = false; if (d.bool()) truth.passes = []; }
      if (op === 'push' && s.net && s.push) { s.heard = true; s.push(info()); }
      if (op === 'restore') await u.restore();
      if (op === 'gift' && u.gifts && s.net && d.bool(0.2)) { s.stale = d.bool() && info(); truth.full = true; await u.gifted(); assert(u.full(), 'a gift taken, and locked'); }
      const full = u.full(), was = log.join(' ');
      // An answer just came, and the receipt was read: the app says what the store says (a clock set on ends a pass early, never late).
      if (s.heard && (!ios || s.a.synced || s.receipt)) {
        if (owns()) assert(full, `a payer locked after an answer: ${was}`);
        else if (passed() && s.skew <= 0) assert(full, `a pass that runs, and locked: ${was}`);
        else if (!passed() && (!ios || s.a.synced || op === 'launch' && s.net)) assert(!full, `open with nothing owned: ${was}`);
      }
      if (s.heard && s.disk) assert.deepEqual([s.a.full, s.a.pass ?? 0], [owns() && (!ios || !paid || truth.full || !!s.receipt), passEnd(info())], `the phone keeps another answer: ${was}`);
      // At any time: open only for a payer, one who was (a refund not heard of yet), a pass, or a phone that may have the paid app.
      s.ever ||= owns(); s.passes ||= truth.passes.length > 0; if (!s.ever && !s.passes && !(ios && old)) assert(!full, `opened for free: ${was}`);
      s.top = Math.max(s.top ?? 0, passEnd(info())); if (s.passes && !s.ever && !(ios && old) && s.skew >= 0 && real.t >= s.top) assert(!full, `a pass past its end: ${was}`);
      // Offline, what was saved holds: a payer whose unlock was kept, or whose paid app is not read yet, is never locked.
      if (s.a.full && owns() && !s.net) assert(full, `a payer locked offline: ${was}`); if (paid && old && !s.a.synced && !s.receipt) assert(full, `a buyer of the paid app locked before the receipt was read: ${was}`);
      const p = u.pass(); if (p) assert(p.days >= 0 && p.on === (p.days > 0) || p.on, 'the days left');
    }
  } catch (e) { e.message += `\n${JSON.stringify({ ios, paid, old, truth, a: s.a, net: s.net, skew: s.skew / DAY })}`; throw e; }
}
test('a payer is never locked out, and the game never opens for free', async () => {
  const only = +process.env.SEED; for (let i = only || 1; i <= (only || 1500 * +(process.env.WIDE ?? 1)); i++) try { await play(dice(i)); } catch (e) { e.message = `seed ${i}: ${e.message}`; throw e; }
});
