// Run: npm test. The Workshop's builder: random lists of a player's actions, and each key and drag by hand.
import assert from 'node:assert';
import test from 'node:test';
import { P } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { aim, ballOf, bend, buildNote, cardLine, drag, flip, goalLine, hitAt, pageOf, pickUp, place, remove, renumber, setGoal, TOOLS, tapTool, whyNot } from './build.ts';
import { GRID } from '../rules/rules.ts';
import { codeOf, FREE, freeTable, readCode } from './format.ts';

const eq = assert.deepStrictEqual, proof = [{ ang: 0, speed: 1, a: 0, b: 0, elev: 0 }];
const on = (t = {}) => ({ t: { ...freeTable([[0, 5588, 5588]]), ...t }, tool: 'ball', pick: null, say: '' });
const add = (b, tool, x, y) => place(tapTool(b, tool), x, y), at = b => b.t.pieces.at(-1).at;

test('after any actions the table can be saved and read back, the old value is not changed, and any change drops the proof', () => forAll(300, d => {
  let b = on();
  for (let n = d.int(1, 40); n--;) {
    const was = b, frozen = JSON.stringify(was), x = d.real(-0.2, P.L + 0.2), y = d.real(-0.2, P.W + 0.2), g = hitAt(b, x, y, d.real(0, 0.6));
    if (d.bool(0.3) && b.t.goal.kind !== 255) b = { ...b, t: { ...b.t, proof } };
    const before = b, ids = b.t.balls.slice(1).map(o => o[0]);
    b = d.of([() => add(b, d.of(TOOLS), x, y), () => add(b, d.of(TOOLS), x, y), () => (g ? pickUp(b, g) : b), () => (g ? drag(b, g, d.real(-0.2, P.L + 0.2), d.real(-0.2, P.W + 0.2)) : b), () => flip(b), () => bend(b), () => renumber(b, d.of([1, -1])), () => remove(b),
      () => (ids.length ? setGoal(b, d.of([{ kind: 0, ball: d.of(ids), shots: d.int(1, 9) }, { kind: 1, ball: 0, shots: d.int(1, 9) }, FREE])) : b)])() ?? b;
    assert.strictEqual(JSON.stringify(was), frozen);
    const back = readCode(codeOf(b.t)); assert(back, JSON.stringify(b.t)); eq(back, b.t);
    if (b.t !== before.t) eq(b.t.proof, []); else eq(b.t.proof, before.t.proof);
  }
}));

test('a tap puts down the card in hand, whole and on the cloth, and picks it', () => {
  let b = add(on(), 'wall', 1, 0.5); eq([at(b), b.pick, buildNote(b, false)], [[[10000, 3500], [10000, 6500]], { piece: 0 }, 'Balls bounce off both sides'], '300 mm');
  eq(at(add(b, 'gate', 1, 0)), [[10000, 0], [10000, 3000]], 'at the edge it moves in'); eq(at(add(b, 'ramp', 1, 9)), [[10000, 9176], [10000, 11176]], '200 mm');
  eq([at(add(b, 'post', 9, -9)), at(add(b, 'bumper', 0.5, 0.5)), at(add(b, 'track', 0, 0.5))], [[[22352, 0]], [[5000, 5000]], [[0, 5000], [3000, 5000]]]);
  b = add(b, 'ball', 1.5, 0.3); eq([b.t.balls, ballOf(b), buildNote(b, false)], [[[0, 5588, 5588], [1, 15000, 3000]], 1, 'The 1']);
  eq(place(b, NaN, 1), b);
});

test('at a limit the note says so, and the next action takes it away', () => {
  let b = on(); for (let i = 0; i < 24; i++) b = add(b, 'post', 0.05 * i, 0.5); assert.strictEqual(b.say, '');
  const full = place(b, 1, 1); assert.strictEqual(full.t, b.t); eq([buildNote(full, true), full.pick], ['24 pieces is the most.', null]); eq(buildNote(tapTool(full, 'wall'), false), 'Wall. Tap to add. Drag to move.');
  for (let i = 0; i < 15; i++) b = add(b, 'ball', 0.1 + 0.1 * i, 0.1); eq(b.t.balls.length, 16);
  const more = place(b, 1, 1); assert.strictEqual(more.t, b.t); eq(buildNote(more, false), '15 balls is the most.'); eq(pickUp(more, { ball: 2 }).say, ''); eq(drag(more, { ball: 0 }, 1, 1).say, '');
});

test('a touch takes the ball under it, else the nearest thing in reach; the outer quarters of a line are its ends', () => {
  const b = on({ balls: [[0, 5588, 5588], [4, 10000, 5000]], pieces: [{ k: 'wall', at: [[10000, 4900], [18000, 4900]] }, { k: 'post', at: [[3000, 3000]] }, { k: 'track', at: [[2000, 9000], [6000, 9000], [6000, 6000]] }] });
  const hit = (x, y, r = 0.1) => hitAt(b, x, y, r);
  eq(hit(1.0, 0.49), { ball: 1 }, 'the ball that lies on the wall'); eq([hit(1.1, 0.49), hit(1.4, 0.5), hit(1.7, 0.55), hit(1.9, 0.49), hit(1.91, 0.49)], [{ piece: 0, point: 0 }, { piece: 0 }, { piece: 0, point: 1 }, { piece: 0, point: 1 }, null]);
  eq([hit(0.3, 0.399), hit(0.3, 0.401)], [{ piece: 1 }, null]); eq([hit(0.22, 0.9), hit(0.4, 0.9), hit(0.6, 0.9), hit(0.6, 0.75), hit(0.6, 0.62)], [{ piece: 2, point: 0 }, { piece: 2 }, { piece: 2, point: 1 }, { piece: 2 }, { piece: 2, point: 2 }]);
  eq([hit(1.18, 0.49), hit(1.62, 0.49)], [{ piece: 0, point: 0 }, { piece: 0, point: 1 }], 'a quarter, not less');
  eq(hit(0.59, 0.56), { ball: 0 }, 'the nearer one');
});

test('a drag moves a piece whole and holds it on the cloth, or one end, which joins another end and is never too short', () => {
  const b = on({ pieces: [{ k: 'wall', at: [[10000, 3000], [10000, 6000]] }, { k: 'ramp', at: [[15000, 5000], [15000, 7000]] }, { k: 'post', at: [[12000, 9000]] }, { k: 'track', at: [[2000, 2000], [4000, 2000], [4000, 4000]] }] }), a = (g, x, y) => drag(b, g, x, y);
  eq(a({ piece: 0 }, 1.1, 0.4).t.pieces[0].at, [[11000, 4000], [11000, 7000]]); eq(a({ piece: 0 }, 9, 9).t.pieces[0].at, [[22352, 8176], [22352, 11176]]); eq(a({ piece: 0 }, -9, -9).t.pieces[0].at, [[0, 0], [0, 3000]]);
  assert.strictEqual(a({ piece: 0 }, 1, 0.3), b, 'not moved: nothing to save');
  eq(a({ piece: 0, point: 1 }, 1.2, 0.3).t.pieces[0].at, [[10000, 3000], [12000, 3000]], 'turned');
  eq(a({ piece: 0, point: 1 }, 1.5, 0.475).t.pieces[0].at[1], [15000, 5000], '25 mm from the ramp\'s end'); eq(a({ piece: 0, point: 1 }, 1.5, 0.4749).t.pieces[0].at[1], [15000, 4749]);
  eq(a({ piece: 0, point: 1 }, 1.2, 0.9).t.pieces[0].at[1], [12000, 9000]); eq(a({ piece: 0, point: 1 }, 1.21, 0.9).t.pieces[0].at[1], [12100, 9000], 'a post has no end');
  assert.strictEqual(a({ piece: 0, point: 1 }, 1, 0.3299), b, 'under 30 mm'); eq(a({ piece: 0, point: 1 }, 1, 0.33).t.pieces[0].at[1], [10000, 3300]);
  eq(a({ piece: 0, point: 0 }, 1.5, -3).t.pieces[0].at[0], [15000, 0]); eq(a({ piece: 0, point: 0 }, 0.21, 0.2).t.pieces[0].at[0], [2000, 2000]);
  eq(a({ piece: 3, point: 1 }, 1, 0.31).t.pieces[3].at[1], [10000, 3100], 'a bend joins nothing'); eq(a({ piece: 3, point: 2 }, 0.21, 0.2).t.pieces[3].at[2], [2100, 2000], 'a track does not join itself');
  assert.strictEqual(a({ piece: 0, point: 1 }, 1, 0.6), b, 'an end held where it is changes nothing'); const two = on({ balls: [[0, 5588, 5588], [1, 9000, 5000]] }); assert.strictEqual(drag(two, { ball: 1 }, 5588 * GRID, 5588 * GRID), two, 'a ball has no place on another');
  assert.strictEqual(a({ piece: 0 }, NaN, 1), b); eq(a({ ball: 0 }, 1, 0.3).t.balls[0], [0, 10000, 3000]);
});

test('the keys: number, flip, bend, remove; each is off when it means nothing', () => {
  let b = on({ balls: [[0, 5588, 5588], [1, 9000, 5000], [2, 12000, 5000], [4, 15000, 5000]], goal: { kind: 0, ball: 2, shots: 3 } });
  const two = pickUp(b, { ball: 2 }), up = renumber(two, 1); eq([up.t.balls.map(o => o[0]), up.t.goal, up.pick], [[0, 1, 3, 4], { kind: 0, ball: 3, shots: 3 }, { ball: 2 }], 'the goal follows its ball');
  eq(renumber(up, 1).t.balls[2][0], 5, 'over the 4'); eq([renumber(two, -1), renumber(pickUp(b, { ball: 0 }), 1), renumber(b, 1)], [null, null, null]); eq(renumber(pickUp(on({ balls: [[0, 5588, 5588], [15, 9000, 5000]] }), { ball: 1 }), 1), null);
  eq(renumber(pickUp(b, { ball: 1 }), 1).t.goal.ball, 2);
  eq([remove(two).t.goal, remove(two).pick, remove(pickUp(b, { ball: 1 })).t.goal.ball], [FREE, null, 2], 'its ball gone, the goal is gone'); eq([remove(pickUp(b, { ball: 0 })), remove(b)], [null, null], 'the cue ball stays');
  const every = on({ balls: b.t.balls.slice(0, 2), goal: { kind: 1, ball: 0, shots: 1 } }); eq(remove(pickUp(every, { ball: 1 })).t.goal, FREE);
  const gate = add(b, 'gate', 1, 0.5); eq([at(flip(gate)), at(flip(flip(gate))), at(flip(add(b, 'ramp', 1, 0.5)))], [[[10000, 6500], [10000, 3500]], at(gate), [[10000, 6000], [10000, 4000]]]); eq([flip(add(b, 'wall', 1, 0.5)), flip(add(b, 'track', 1, 0.5)), flip(two), bend(gate)], [null, null, null, null]);
  let t = add(b, 'track', 1, 0.5); t = bend(t); eq(at(t), [[8500, 5000], [10000, 5000], [11500, 5000]]); t = drag(t, { piece: 0, point: 1 }, 0.9, 0.5); eq(at(bend(t))[2], [10250, 5000], 'in the longest stretch');
  for (let i = 0; i < 3; i++) t = bend(t); eq([at(t).length, bend(t)], [6, null]);
  eq(bend(on({ pieces: [{ k: 'track', at: [[5000, 5000], [5599, 5000]] }] })), null); const short = on({ pieces: [{ k: 'track', at: [[5000, 5000], [5599, 5000]] }] }); eq(bend(pickUp(short, { piece: 0 })), null, 'each half would be under 30 mm');
  eq(remove(gate).t.pieces, []);
});

test('the note names the card in hand: at a large text size the card shows its sign only', () => {
  eq(TOOLS.map(k => buildNote(tapTool(on(), k), false)), ['Ball', 'Wall', 'Gate', 'Post', 'Bumper', 'Ramp', 'Track'].map(k => `${k}. Tap to add. Drag to move.`));
});

test('the note says it once when the goal goes with its ball', () => {
  const say = 'The goal went with its ball.', one = on({ balls: [[0, 5588, 5588], [2, 12000, 5000], [5, 9000, 5000]], goal: { kind: 0, ball: 2, shots: 3 } });
  const gone = remove(pickUp(one, { ball: 1 })); eq([gone.t.goal, buildNote(gone, false)], [FREE, say]);
  eq([buildNote(tapTool(gone, 'wall'), false).includes(say), remove(pickUp(gone, { ball: 1 })).say, remove(pickUp(one, { ball: 2 })).say, setGoal(one, FREE).say], [false, '', '', ''], 'only then');
  const every = on({ balls: one.t.balls.slice(0, 2), goal: { kind: 1, ball: 0, shots: 1 } }); eq(remove(pickUp(every, { ball: 1 })).say, say, 'the last ball of every ball');
});

test('the same goal again keeps the proof; another one drops it', () => {
  const b = on({ balls: [[0, 5588, 5588], [2, 12000, 5000]], goal: { kind: 0, ball: 2, shots: 3 }, proof }); assert.strictEqual(setGoal(b, { ...b.t.goal }), b);
  eq(setGoal(b, { ...b.t.goal, shots: 4 }).t.proof, []);
});

test('the words of a card, a goal and a refusal', () => {
  const t = freeTable([[0, 5588, 5588], [5, 9000, 5000]]), one = { kind: 0, ball: 5, shots: 3 };
  eq([aim(FREE), aim(one), aim({ kind: 1, ball: 0, shots: 1 }), goalLine(FREE), goalLine(one), goalLine({ kind: 1, ball: 0, shots: 1 })], ['Free table', 'Pot the 5', 'Pot every ball', 'Free table', 'Pot the 5 in at most 3 shots', 'Pot every ball in at most 1 shot']);
  eq([cardLine(t), cardLine({ ...t, goal: one }), cardLine({ ...t, goal: one, proof: [...proof, ...proof] })], ['Free table', 'Draft', 'Proven · Par 2']);
  const wall = { k: 'wall', at: [[9000, 4000], [9000, 6000]] }, track = { k: 'track', at: [[12000, 5000], [12000, 0]] };
  eq([whyNot(t), whyNot({ ...t, pieces: [wall, track] }), whyNot({ ...t, pieces: [track] })], ['', 'A ball sits in a wall or a post.', 'A track ends where a ball cannot lie.']);
  eq([buildNote(on(), true), buildNote(pickUp(on(), { ball: 0 }), false), buildNote(pickUp(on(), { ball: 0 }), true)], ['Not saved', 'The cue ball stays', 'Not saved']);
});

test('the rail shows all seven cards, or pages of them with a last card for the next page; no card is under 44 pt', () => {
  eq(pageOf(356, 0), { tools: TOOLS, slots: 7, tall: 44 }); eq(pageOf(500, 3).tools, TOOLS);
  for (let h = 150; h < 356; h++) { // a landscape rail of 640x360 is about 290
    const all = [], { slots, tall } = pageOf(h, 0); for (let k = 0; all.length < 7; k++) { const { tools } = pageOf(h, k); assert(tools.length && tools.length < slots, `${h}`); all.push(...tools); }
    eq(all, TOOLS, `${h}`); assert(tall >= 44, `${h}: ${tall}`); eq(pageOf(h, Math.ceil(7 / (slots - 1))).tools, pageOf(h, 0).tools, 'round again');
  }
});
