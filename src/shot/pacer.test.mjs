// Run: npm test   (checks when the aim guide is worked out off the JS thread: src/shot/pacer.ts)
import assert from 'node:assert';
import { dice } from '../forall.mjs';
import { FAST, guidePacer } from './pacer.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const flush = () => new Promise(r => setTimeout(r, 0));
// A clock the test moves, a sync guide that costs `ms`, and a far guide that waits until the test lets it go.
const rig = (ms, far = true) => {
  const r = { t: 0, ms, shown: [], sync: [], sent: [], wait: [] };
  r.p = guidePacer(a => { r.sync.push(a); r.t += r.ms; return 'g' + a; }, far ? a => { r.sent.push(a); return new Promise((ok, no) => r.wait.push({ ok: () => { r.t += r.ms; ok('g' + a); }, no })); } : null, (g, cost, off) => r.shown.push([g, cost, off]), () => r.t);
  return r;
};
{ // A cheap guide is on the JS thread and on screen at once.
  const r = rig(1); r.p.ask(1); r.p.ask(2);
  assert.deepStrictEqual(r.shown, [['g1', 1, false], ['g2', 1, false]]); assert(!r.sent.length);
  ok('a guide under ' + FAST + ' ms stays on the JS thread');
}
{ // A slow one moves the next to the other thread; while it is away only the newest ask waits.
  const r = rig(20); r.p.ask(1); r.p.ask(2); r.p.ask(3); r.p.ask(4);
  assert.deepStrictEqual([r.sync, r.sent], [[1], [2]], 'one slow guide on the JS thread, then away');
  r.wait[0].ok(); await flush();
  assert.deepStrictEqual(r.sent, [2, 4], '3 was dropped'); r.wait[1].ok(); await flush();
  assert.deepStrictEqual(r.shown.map(s => [s[0], s[2]]), [['g1', false], ['g2', true], ['g4', true]]);
  r.ms = 1; r.p.ask(5); r.wait[2].ok(); await flush(); r.p.ask(6);
  assert.deepStrictEqual(r.sync, [1, 6], 'a quick round trip brings the work back');
  ok('a slow guide goes off the JS thread, the latest ask wins, a fast one comes back');
}
{ // A pull goes far at once: no slow guide on the JS thread first.
  const r = rig(20); r.p.ask(1, true);
  assert.deepStrictEqual([r.sync, r.sent], [[], [1]]);
  ok('a pull on the rail never works out its guide on the JS thread');
}
{ // The table changed while a guide was away: it is not shown, and the ask after the change still runs.
  const r = rig(20); r.p.ask(1, true); r.p.ask(2, true); r.p.drop(); r.p.ask(3, true);
  r.wait[0].ok(); await flush(); assert.deepStrictEqual([r.shown, r.sent], [[], [1, 3]]);
  r.wait[1].ok(); await flush(); assert.deepStrictEqual(r.shown.map(s => s[0]), ['g3']);
  ok('a guide for a table that changed is dropped');
}
{ // The other thread fails: that guide is worked out on the JS thread, and the next still goes far. Only after 3
  // failures in a row does the JS thread do all later ones; a guide that comes back starts the count again.
  globalThis.__DEV__ = false;
  const r = rig(20), fail = async (i) => { r.wait[i].no(new Error('x')); await flush(); };
  r.p.ask(1, true); await fail(0); r.p.ask(2, true);
  assert.deepStrictEqual([r.sync, r.sent, r.shown.map(s => s[0])], [[1], [1, 2], ['g1']], 'one failure: still far');
  await fail(1); r.p.ask(3, true); r.wait[2].ok(); await flush(); // 2 failures, then a guide comes back
  r.p.ask(4, true); await fail(3); r.p.ask(5, true); await fail(4); r.p.ask(6, true);
  assert.deepStrictEqual([r.sync, r.sent], [[1, 2, 4, 5], [1, 2, 3, 4, 5, 6]], 'the guide that came back reset the count');
  await fail(5); r.p.ask(7, true);
  assert.deepStrictEqual([r.sync, r.sent], [[1, 2, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6]], '3 failures in a row: the JS thread from now on');
  assert.deepStrictEqual(r.shown.map(s => s[0]), ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7']);
  const w = rig(20, false); w.p.ask(1, true); assert.deepStrictEqual(w.sync, [1]);
  ok('with no other thread, or one that failed 3 times in a row, the JS thread does the work');
}
{ // The third failure still shows its guide where __DEV__ is not defined (node scripts, the benches).
  const dev = globalThis.__DEV__; delete globalThis.__DEV__;
  const r = rig(20), fail = async (i) => { r.wait[i].no(new Error('x')); await flush(); };
  try { for (let i = 0; i < 3; i++) { r.p.ask(i + 1, true); await fail(i); } } finally { globalThis.__DEV__ = dev; }
  assert.deepStrictEqual(r.shown.map(s => s[0]), ['g1', 'g2', 'g3'], 'the third failed guide is worked out on the JS thread');
  ok('a far thread that fails for good never leaves the pacer stuck');
}
{ // Bounded search, seeds: any order of asks, answers, failures and changes of the table. The guide on screen is never older than
  // the one before it nor from before the last change, one is away at a time, and the last ask is always shown in the end.
  for (let seed = 1; seed <= 400; seed++) {
    const d = dice(seed), r = rig(d.of([1, 20])), log = []; let last = 0, floor = 0, shown = 0, open = 0; const dev = globalThis.__DEV__; globalThis.__DEV__ = false;
    const settle = async bad => { const w = r.wait[open++]; if (bad) w.no(new Error('x')); else w.ok(); await flush(); };
    const check = () => { for (; shown < r.shown.length; shown++) { const g = +r.shown[shown][0].slice(1); assert(g > floor, `seed ${seed}: guide ${g} after ${floor}: ${log.join(' ')}`); floor = g; } assert(r.wait.length - open <= 1, `seed ${seed}: two away: ${log.join(' ')}`); };
    for (let i = 0; i < 25; i++) {
      const op = d.of(['ask', 'ask', 'ask', 'drop', 'ok', 'ok', 'fail', 'ms']); log.push(op);
      if (op === 'ask') r.p.ask(++last, d.bool(0.3)); if (op === 'drop') { r.p.drop(); floor = Math.max(floor, last); } if (op === 'ms') r.ms = d.of([1, 20]);
      if ((op === 'ok' || op === 'fail') && open < r.wait.length) await settle(op === 'fail'); check();
    }
    while (open < r.wait.length) { await settle(d.bool(0.3)); check(); }
    assert.equal(floor, last, `seed ${seed}: the last ask is not on screen: ${log.join(' ')}`); globalThis.__DEV__ = dev;
  }
  ok('whatever comes back in whatever order, the newest guide is the one on screen');
}
