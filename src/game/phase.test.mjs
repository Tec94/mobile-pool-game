// Run: npm test. The phase of a shot (phase.ts) against the expressions of the table screen it was written from.
import assert from 'node:assert';
import test from 'node:test';
import { askOnce, mayAct, phaseOf, shownCall, shut, theirs } from './phase.ts';

const FLAGS = ['offer', 'moving', 'rec', 'stay', 'choice', 'over', 'visited', 'done', 'watch', 'said'];
const REST = { ...Object.fromEntries(FLAGS.map(k => [k, false])), vs: false, turn: 0 };
const live = o => ({ seat: 0, up: true, end: false, shown: 0, steps: 0, ...o });
const both = [false, true];
const NETS = [undefined, ...[0, 1].flatMap(seat => both.flatMap(up => both.flatMap(end => [[0, 0], [0, 1], [1, 1], [1, 3], [3, 3]].map(([shown, steps]) => ({ seat, up, end, shown, steps })))))];
const WHOSE = both.flatMap(vs => [0, 1].flatMap(turn => NETS.map(net => ({ vs, turn, net }))));
const every = f => { for (let m = 0; m < 1 << FLAGS.length; m++) { const flags = Object.fromEntries(FLAGS.map((k, i) => [k, !!(m >> i & 1)])); for (const w of WHOSE) f({ ...flags, ...w }); } };

// The screen's own expressions (GameScreen.tsx bot and shut, useAiTurn.ts play's guard, at e11a5d3), over refs that hold these facts.
const screen = f => {
  const table = { current: { rec: f.rec ? {} : null, rules: { turn: f.turn, choice: f.choice ? [{}] : null, phase: f.over ? 'over' : 'play' } } }, t = table.current;
  const moving = { current: f.moving }, stay = { current: f.stay ? {} : null }, offerNow = () => (f.offer ? ['kit'] : []);
  const wk = f.visited ? {} : undefined, visited = () => true, sr = f.done ? { done: () => true } : undefined;
  const L = f.watch || f.said ? {} : undefined, les = { current: { stage: f.watch ? 'watch' : 'solo', said: f.said ? {} : null } };
  const vs = f.vs, seat = f.net?.seat ?? -1, net = f.net && { now: () => ({ up: f.net.up, end: f.net.end ? {} : null, shown: f.net.shown, steps: Array(f.net.steps).fill({}) }) };
  const bot = () => (net ? !net.now().up || !!net.now().end || table.current.rules.turn !== seat || net.now().shown < net.now().steps.length : vs && table.current.rules.turn === 1);
  return {
    bot: bot(),
    shut: offerNow().length > 0 || moving.current || !!t.rec || !!stay.current || !!t.rules.choice || t.rules.phase === 'over' || (!!wk && visited(t.rules)) || !!sr?.done() || (!!L && (les.current.stage === 'watch' || !!les.current.said)) || bot(),
    bails: moving.current || !!t.rec || t.rules.phase === 'over' || !bot(),
  };
};

test('shut, theirs and the AI\'s guard are the screen\'s own, over every combination of the flags', () => {
  let n = 0;
  every(f => {
    const s = screen(f); n++;
    if (shut(f) !== s.shut || theirs(f) !== s.bot || mayAct(f) !== !s.bails) assert.fail(JSON.stringify([f, s])); // one assert a case would be slow
  });
  assert.strictEqual(n, 1024 * 4 * 41);
});

test('the first flag that holds names the phase; every phase is reached, and one alone lets the player strike', () => {
  const names = ['offer', 'moving', 'ruling', 'stay', 'choice', 'over', 'visited', 'done', 'watch', 'said'], seen = new Set(), open = new Set();
  every(f => {
    const p = phaseOf(f), i = FLAGS.findIndex(k => f[k]); seen.add(p); if (!shut(f)) open.add(p);
    if (p !== (i >= 0 ? names[i] : theirs(f) ? 'theirs' : 'aiming')) assert.fail(`${p}: ${JSON.stringify(f)}`);
  });
  assert.deepStrictEqual([...seen].sort(), [...names, 'theirs', 'aiming'].sort());
  assert.deepStrictEqual([...open], ['aiming']);
});

test('#329: the pick card holds the player\'s break, and the pick gives it back', () => {
  const card = { ...REST, vs: true, offer: true };
  assert.deepStrictEqual([phaseOf(card), shut(card)], ['offer', true]);
  assert.deepStrictEqual([phaseOf({ ...card, offer: false }), shut({ ...card, offer: false })], ['aiming', false]);
});

test('b37d29e: a live step still to show holds the controls; once it is reported they are the player\'s', () => {
  const f = net => ({ ...REST, net: live(net) });
  assert.strictEqual(phaseOf(f({ shown: 2, steps: 3 })), 'theirs', 'ruled, not reported yet: a lock read here stays on');
  assert.strictEqual(phaseOf(f({ shown: 3, steps: 3 })), 'aiming');
  assert.strictEqual(phaseOf({ ...f({ shown: 3, steps: 3 }), turn: 1 }), 'theirs');
});

test('9bd3365: from the strike to its ruling the phase is one of three, so no hint to aim shows under rolling balls', () => {
  const quiet = f => ['moving', 'ruling', 'stay'].includes(phaseOf(f));
  every(f => { if ((f.moving && !f.rec) || (f.offer && (f.rec || f.stay))) return; if (quiet(f) !== (f.rec || f.stay)) assert.fail(JSON.stringify(f)); }); // the screen's test: rec || stay; the flag sets it never holds are left out
  assert.deepStrictEqual([{ moving: true, rec: true }, { rec: true }, { stay: true }, {}].map(o => phaseOf({ ...REST, ...o })), ['moving', 'ruling', 'stay', 'aiming']);
});

test('3714cbd: a move that bails out clears the shown call, the first move shows its own, a later one keeps it', () => {
  assert.deepStrictEqual([0, 1, 2].map(stage => shownCall(4, false, stage, 2)), [-1, -1, -1]);
  assert.strictEqual(shownCall(-1, true, 0, 2), 2);
  assert.strictEqual(shownCall(-1, true, 0, 0), 0, 'pocket 0 is a call');
  assert.deepStrictEqual([shownCall(4, true, 0, -1), shownCall(4, true, 1, 2), shownCall(4, true, 2, 2)], [4, 4, 4]);
});

test('bc06214: the same table asks for one think, another rules object for a new one', () => {
  let n = 0; const a = { turn: 1 }, b = { turn: 1 }, ask = rules => () => ({ rules, n: ++n }); // equal, not the same: a take-back lays the same rules again
  const first = askOnce(null, a, ask(a));
  assert.strictEqual(askOnce(first, a, ask(a)), first);
  assert.strictEqual(n, 1);
  assert.deepStrictEqual(askOnce(first, b, ask(b)), { rules: b, n: 2 });
});
