// Run: npm test. The order of RevenueCat's paywalls (src/account/walls.ts), with the screens faked.
import assert from 'node:assert';
import test from 'node:test';
import { walls } from './walls.ts';
import { isPass } from './unlock.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

// The screens: placement -> offering (with what it sells), and what each screen answers in turn; every call recorded.
function setup({ offerings = {}, answers = [], pass = null, buys = true } = {}) {
  const calls = [], s = { full: false };
  const screens = {
    offering: async p => { calls.push(['offering', p]); const o = offerings[p ?? 'current']; if (o instanceof Error) throw o; return o ?? null; },
    sells: (o, what) => o.sells.includes(what),
    present: async o => { calls.push(['present', o.id]); const r = answers.shift() ?? 'CANCELLED'; if (r instanceof Error) throw r; if (r === 'PURCHASED' && buys) s.full = true; return r; },
  };
  const u = { full: () => s.full, pass: () => pass, refresh: async () => { calls.push(['refresh']); } };
  return { sell: walls(screens, u), calls, s };
}
const ALL = { current: { id: 'default', sells: ['lifetime'] }, locked_tap: { id: 'tap', sells: ['lifetime'] }, week_pass: { id: 'week', sells: ['pass', 'lifetime'] } };

test('each screen by its placement: a win shows the current offering, a locked tap its placement', async () => {
  const w = setup({ offerings: ALL, answers: ['PURCHASED'] });
  eq(await w.sell('won'), 'bought');
  eq(w.calls, [['offering', null], ['present', 'default'], ['refresh']]);
  const t = setup({ offerings: ALL, answers: ['PURCHASED'] });
  eq(await t.sell('tap'), 'bought');
  eq(t.calls.slice(0, 2), [['offering', 'locked_tap'], ['present', 'tap']]);
});

test('a locked tap said no: the week pass screen, once a session; never after a win', async () => {
  const t = setup({ offerings: ALL, answers: ['CANCELLED', 'CANCELLED', 'CANCELLED'] });
  eq(await t.sell('tap'), 'closed');
  eq(t.calls, [['offering', 'locked_tap'], ['present', 'tap'], ['offering', 'week_pass'], ['present', 'week']]);
  eq(await t.sell('tap'), 'closed'); eq(t.calls.length, 6, 'the second tap: no week pass screen');
  const w = setup({ offerings: ALL, answers: ['CANCELLED'] });
  eq(await w.sell('won'), 'closed'); eq(w.calls.length, 2, 'after a win: no second screen');
  const b = setup({ offerings: ALL, answers: ['CANCELLED', 'PURCHASED'] });
  eq(await b.sell('tap'), 'bought', 'the pass bought from it');
});

test('a screen that cannot sell, or fails, falls back to the own paywall', async () => {
  eq(await setup({ offerings: {} }).sell('won'), 'own', 'no offering');
  eq(await setup({ offerings: { current: new Error('offline') } }).sell('won'), 'own', 'offline');
  eq(await setup({ offerings: { current: { id: 'x', sells: [] } } }).sell('won'), 'own', 'an offering without the lifetime package');
  eq(await setup({ offerings: ALL, answers: ['ERROR'] }).sell('won'), 'own');
  eq(await setup({ offerings: ALL, answers: [new Error('native')] }).sell('won'), 'own', 'a throw');
  eq(await setup({ offerings: ALL, answers: ['NOT_PRESENTED'] }).sell('tap'), 'own');
  eq(await setup({ offerings: { ...ALL, week_pass: { id: 'week', sells: ['lifetime'] } }, answers: ['CANCELLED'] }).sell('tap'), 'closed', 'a week pass offering with no pass: no screen');
  eq(await setup({ offerings: ALL, answers: ['RESTORED'], buys: false }).sell('won'), 'closed', 'a restore that found nothing');
  const none = walls(null, { full: () => false, pass: () => null, refresh: async () => {} });
  eq(await none('tap'), 'own', 'no RevenueCat paywalls here (the web, the App Clip)');
});

test('a player who bought a week pass gets the own paywall (its upgrade offer), never a RevenueCat screen', async () => {
  const p = setup({ offerings: ALL, pass: { on: false, days: 0 } });
  eq([await p.sell('tap'), p.calls], ['own', []]);
});

test('the week pass product: its id, or its Play purchase option', () => {
  eq(['week_pass', 'week_pass:buy', 'week_pass_599', 'full_unlock'].map(isPass), [true, true, false, false]);
});

test('a screen whose offering came after the player moved on (a match started) does not open', async () => {
  const t = setup({ offerings: ALL });
  eq(await t.sell('tap', () => false), 'closed');
  eq(t.calls, [['offering', 'locked_tap']]);
});
