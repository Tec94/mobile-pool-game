// Run: npm test. The table format (docs/workshop-format.md): a table to its text code and back, every code the reader
// must refuse, what makes a table unplayable, and the rounding of a stroke.
import assert from 'node:assert';
import test from 'node:test';
import { P } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { GRID, nearSpot } from '../rules/rules.ts';
import { codeOf, faults, freeTable, HOUSE, playable, readCode, roundShot } from './format.ts';
import { houseStroke } from './level.ts';

// Made with the writer of the format's prototype (prototypes/workshop/spike/level.mjs encode, at commit 756a14d): the app and the prototype share one format.
const MADE = [
  ['AQgCANQV1BUBK0zxJwD_AP8BAAAAAAAAAA', [[0, 5588, 5588], [1, 19499, 10225]]],
  ['AQgEABMBlSoPPVYTAQioK9QVA6grEBgA_wD_AQAAAAAAAAA', [[0, 275, 10901], [15, 22077, 275], [8, 11176, 5588], [3, 11176, 6160]]],
  ['AQgQAKAPuAsPcBfQBw4sGigjDegc0AcMpB8oIwtgItAHChwlKCMJ2CfQBwiUKigjB1At0AcGDDAoIwXIMtAHBIQ1KCMDQDjQBwL8OigjAbg90AcA_wD_AQAAAAAAAAA',
    [[0, 4000, 3000], ...Array.from({ length: 15 }, (_, i) => [15 - i, 6000 + 700 * i, i % 2 ? 9000 : 2000])]],
];
const layout = d => { const T = [], left = Array.from({ length: 15 }, (_, i) => i + 1); for (let n = d.int(1, 16); n--;) T.push([T.length ? left.splice(d.int(0, left.length - 1), 1)[0] : 0, ...nearSpot(T, d.real(0, P.L), d.real(0, P.W))]); return T; };
const bytes = code => [...Buffer.from(code, 'base64url')], code = b => Buffer.from(b).toString('base64url');
const refused = (c, why) => assert.strictEqual(readCode(c), null, why);

// A table with one of each piece, a goal and a proof, written by the same prototype.
const [WALL, FULL] = [{ k: 'wall', at: [[1000, 2000], [4000, 2000]] }, {
  balls: [[0, 5588, 5588], [5, 12000, 6000]], goal: { kind: 0, ball: 5, shots: 3 },
  pieces: [{ k: 'wall', at: [[1000, 2000], [4000, 2000]] }, { k: 'gate', at: [[0, 0], [22352, 11176]] }, { k: 'post', at: [[9000, 9000]] }, { k: 'bumper', at: [[15000, 3000]] }, { k: 'ramp', at: [[7000, 1000], [7000, 3000]] }, { k: 'track', at: [[16000, 8000], [18000, 8000], [18000, 5000]] }],
  proof: [roundShot({ ang: 5.5, speed: 1.234, a: -0.1, b: 0.2, elev: 0.3 }), roundShot({ ang: 0, speed: 3.877, a: 0, b: -0.3, elev: 0 })],
}];
const FULL_CODE = 'AQgCANQV1BUF4C5wFwYA6APQB6AP0AcBAAAAAFBXqCsCKCMoI9wAA5g6uAssAQRYG-gDWBu4CwUDgD5AH1BGQB9QRogTAAX_AwAAAAAAAAIVF-DSBJz_yAC4CwAAACUPAADU_gAA';
const has = (t, ...cs) => { for (const [change, why] of cs) refused(codeOf({ ...t, ...change }), why); };

test('codes made by the prototype read to their tables, and the app writes the same codes', () => {
  for (const [c, T] of [...MADE.map(([c, T]) => [c, freeTable(T)]), [FULL_CODE, FULL]]) { assert.deepStrictEqual(readCode(c), T); assert.strictEqual(codeOf(T), c); }
});
// Any table the reader takes: balls anywhere legal, every kind of piece, a goal, a proof.
const any = d => {
  const balls = layout(d), at = () => [d.int(0, 22352), d.int(0, 11176)], next = ([x, y]) => { for (;;) { const q = at(); if (Math.hypot(q[0] - x, q[1] - y) >= 300) return q; } }, pieces = d.many(24, () => { const k = d.of(['wall', 'gate', 'post', 'bumper', 'ramp', 'track']), p = [at()]; for (let n = k === 'post' || k === 'bumper' ? 0 : k === 'track' ? d.int(1, 5) : 1; n--;) p.push(next(p.at(-1))); return { k, at: p }; });
  const kind = balls.length > 1 ? d.of([0, 1, 255]) : 255, ball = kind ? 0 : d.of(balls.slice(1))[0];
  return { balls, pieces, goal: { kind, ball, shots: kind === 255 ? 1 : d.int(1, 9) }, proof: kind === 255 ? [] : d.many(9, () => houseStroke({ ang: d.real(-9, 9), speed: d.real(0.01, 4), a: d.real(-0.4, 0.4), b: d.real(-0.4, 0.4), elev: d.real(0, 1.4) })) };
};
test('every table reads back the same, playable or not', () => { let red = 0; forAll(400, d => { const t = any(d), c = codeOf(t); assert.match(c, /^[\w-]+$/); assert.deepStrictEqual(readCode(c), t); if (!playable(t)) red++; }); assert(red > 50 && red < 390, `${red}`); });
test('the longest table is 1,100 characters at the most', () => {
  const t = { balls: Array.from({ length: 16 }, (_, i) => [i, 1000 + 1000 * i, 1000]), pieces: Array.from({ length: 24 }, (_, i) => ({ k: 'track', at: Array.from({ length: 6 }, (_, j) => [500 * i, 1000 * j]) })), goal: { kind: 1, ball: 0, shots: 9 }, proof: Array(9).fill(FULL.proof[0]) }, c = codeOf(t);
  assert.deepStrictEqual(readCode(c), t); assert(c.length === 1091, `${c.length}`);
});

test('a damaged code is refused and never throws', () => forAll(300, d => {
  const c = codeOf(any(d)), b = bytes(c);
  refused(c.slice(0, d.int(0, c.length - 1)), 'cut short'); refused(code(b.slice(0, d.int(0, b.length - 1))), 'whole bytes cut off');
  refused(code([...b, ...Array.from({ length: d.int(1, 9) }, () => d.int(0, 255))]), 'bytes added'); refused(c + d.of(['A', '=', ' ', '\n']), 'text added');
  refused(code([d.of([0, 2, 3, 255]), ...b.slice(1)]), 'a format it does not know'); refused(code([1, d.of([0, 7, 9]), ...b.slice(2)]), 'another table size');
  const i = d.int(0, c.length - 1); refused(c.slice(0, i) + d.of(['+', '/', '=', '%', 'é', '\u{1F3B1}']) + c.slice(i + 1), 'a letter outside base64url');
  refused(Array.from({ length: d.int(0, 80) }, () => String.fromCharCode(d.int(32, d.of([126, 0xffff])))).join(''), 'random text');
  readCode(code([1, 8, ...Array.from({ length: d.int(0, 900) }, () => d.int(0, 255))])); // random bytes: whatever it says, it does not throw
  const at = d.int(0, b.length - 1), t = readCode(code([...b.slice(0, at), d.of([255, d.int(0, 255)]), ...b.slice(at + 1)])); if (t) whole(t);
}));
// What a code that is taken gives: a table that saves and reads back, with pieces the app knows.
function whole(t) { assert.deepStrictEqual(readCode(codeOf(t)), t, 'one byte changed: refused, or another whole table'); assert(t.pieces.every(p => ['wall', 'gate', 'post', 'bumper', 'ramp', 'track'].includes(p.k)), 'a kind it does not know'); }
test('a piece of an unknown kind is refused, whatever number of balls lie before it', () => {
  refused('AQgBANQV1BUB_-gD6AO4C-gD_wD_AQAAAAAAAAA', 'kind 255 on one ball');
  for (let n = 1; n <= 16; n++) { const balls = Array.from({ length: n }, (_, i) => [i, 1000 + 1000 * i, 1000]), b = bytes(codeOf({ ...freeTable(balls), pieces: [WALL] })); for (let k = 6; k < 256; k++) { const c = [...b]; c[4 + 5 * n] = k; refused(code(c), `kind ${k}, ${n} balls`); } }
});
test('text over 1,100 characters is refused before it is read', () => { refused('A'.repeat(1101), 'too long'); const t0 = performance.now(); refused('A'.repeat(5e6), 'far too long'); assert(performance.now() - t0 < 50); });

test('balls: none, 17, no cue ball first, a number twice or over 15, or a ball that may not lie there', () => {
  const T = MADE[0][1], of = balls => refused(codeOf(freeTable(balls)), JSON.stringify(balls));
  of([]); of([[1, 5000, 5000]]); of([[1, 5000, 5000], [0, 9000, 5000]]); of([...T, [1, 9000, 5000]]); of([...T, [0, 9000, 5000]]); of([...T, [16, 9000, 5000]]);
  of(Array.from({ length: 17 }, (_, i) => [i, 1000 + 1000 * i, 1000])); of([...T, [2, 19499 + 571, 10225]]); of([[0, 100, 5000]]);
});
test('pieces: 25, an unknown kind, a point off the cloth, a short one, a track of 1 or 7 points, another radius', () => {
  const T = freeTable(MADE[0][1]), one = (k, ...at) => ({ pieces: [{ k, at }] }), b = bytes(codeOf({ ...T, ...one('post', [9000, 9000]) })), at = 3 + 5 * T.balls.length + 1;
  const good = (...cs) => { for (const c of cs) assert(readCode(codeOf({ ...T, ...c })), JSON.stringify(c)); };
  good({ pieces: Array(24).fill(WALL) }, one('wall', [0, 0], [300, 0]), one('ramp', [22352, 11176], [22352, 10876]), one('track', [0, 0], [180, 240])); has(T, [{ pieces: Array(25).fill(WALL) }, '25']);
  for (const k of ['wall', 'gate', 'ramp', 'track']) has(T, [one(k, [5000, 5000], [5299, 5000]), 'short'], [one(k, [5000, 5000], [22353, 5000]), 'off the end'], [one(k, [5000, 11177], [9000, 5000]), 'off the side'], [one(k, [5000, 5000], [5000, 5000]), 'no length']);
  has(T, [one('post', [22353, 5]), 'a post off the cloth'], [one('track', [5000, 5000]), 'one point'], [one('track'), 'no point'], [one('track', ...Array.from({ length: 7 }, (_, i) => [1000 * i, 0])), '7 points'], [one('track', [0, 0], [1000, 0], [1100, 0]), 'a short last stretch']);
  assert(readCode(code(b))); const put = (i, v) => refused(code([...b.slice(0, i), v, ...b.slice(i + 1)]), `byte ${i}: ${v}`); put(at, 6); put(at, 255); put(at + 5, 221); put(at, 3); // a kind it does not know; 22.1 mm; a post's radius on a bumper
  put(at + 2, 200); // a place past 32767 is no negative number
});
test('goals: an unknown kind, a ball that is not there, nothing to pot, shots outside 1 to 9, a byte the kind does not use', () => {
  const T = { ...FULL, proof: [] }, goal = (kind, ball, shots) => ({ goal: { kind, ball, shots } });
  has(T, [goal(2, 0, 1), 'kind 2'], [goal(0, 0, 1), 'pot the cue ball'], [goal(0, 4, 1), 'a ball that is not there'], [goal(1, 5, 1), 'every ball, and one'], [goal(0, 5, 0), 'no shots'], [goal(1, 0, 10), '10 shots'], [goal(255, 5, 1), 'free, and a ball'], [goal(255, 0, 2), 'free, and shots']);
  has(freeTable([[0, 5000, 5000]]), [goal(1, 0, 1), 'every ball of none']);
  for (const [g, tail] of [[goal(0, 5, 3), [0, 5, 255, 3, 0, 0, 0, 0, 0, 0, 0]], [goal(1, 0, 3), [1, 0, 255, 3, 0, 0, 0, 0, 0, 0, 0]], [goal(255, 0, 1), [255, 0, 255, 1, 0, 0, 0, 0, 0, 0, 0]]]) {
    const b = bytes(codeOf({ ...T, ...g })), at = b.length - 11; assert.deepStrictEqual(b.slice(at), tail); for (const i of [2, 4, 5, 6, 7, 8, 9]) { const c = [...b]; c[at + i] = 7; refused(code(c), `goal ${tail[0]}, byte ${i}`); }
  }
});
test('strokes: 10, any on a free table, no speed, or one the House Cue cannot play', () => {
  const s = FULL.proof[1], lim = Math.floor(HOUSE.tipLimit * 1000) / 1000;
  has(FULL, [{ proof: Array(10).fill(s) }, '10'], [{ proof: [{ ...s, speed: 0 }] }, 'no speed'], [{ proof: [s, { ...s, speed: 3.878 }] }, 'too hard'], [{ proof: [{ ...s, a: lim + 0.001, b: 0 }] }, 'tip off the ball'], [{ proof: [{ ...s, elev: 1.4001 }] }, 'cue too high']);
  has(freeTable(FULL.balls), [{ proof: [s] }, 'on a free table']); assert(readCode(codeOf({ ...FULL, proof: [{ ...s, a: 0, b: -lim, elev: 1.4 }] })));
});
test('a stroke made for the House Cue is always one the reader takes', () => {
  for (let i = 0; i < 360; i++) { const t = i * Math.PI / 180, s = houseStroke({ ang: t, speed: HOUSE.maxSpeed, a: HOUSE.tipLimit * Math.cos(t), b: HOUSE.tipLimit * Math.sin(t), elev: HOUSE.maxElev }); assert.deepStrictEqual(readCode(codeOf({ ...FULL, proof: [s] }))?.proof, [s], `${i} degrees`); }
});

test('a table is not playable with a ball in a wall, a gate, a post or a bumper, or a track that ends where no ball can lie', () => {
  const R = P.R / GRID, bad = (balls, ...pieces) => { const f = faults({ balls, pieces }); assert.strictEqual(playable({ balls, pieces }), !f.balls.length && !f.tracks.length); return [f.balls, f.tracks]; }, eq = assert.deepStrictEqual;
  const B = [[0, 5000, 5000], [1, 9000, 5000]], none = [[], []], line = (k, y) => ({ k, at: [[8000, y], [10000, y]] }), pin = (k, x) => ({ k, at: [[x, 5000]] });
  for (const k of ['wall', 'gate']) { eq(bad(B, line(k, 5000 + Math.floor(R))), [[1], []], k); eq(bad(B, line(k, 5000 + Math.ceil(R))), none, k); }
  eq(bad(B, { k: 'wall', at: [[9200, 5000], [9600, 5000]] }), [[1], []], 'the end of a wall'); eq(bad(B, { k: 'wall', at: [[9286, 5000], [9600, 5000]] }), none);
  for (const [k, r] of [['post', 220], ['bumper', 300]]) { eq(bad(B, pin(k, 5000 + Math.floor(R + r))), [[0], []], k); eq(bad(B, pin(k, 5000 + Math.ceil(R + r))), none, k); }
  eq(bad(B, line('ramp', 5000), { k: 'track', at: [[5000, 5000], [9000, 5000]] }), none, 'a ramp and a track may lie under a ball, and a track may end at one');
  const to = (x, y) => ({ k: 'track', at: [[15000, 9000], [x, y]] }), edge = Math.ceil(0.96 * R);
  eq([bad(B, to(edge, 3000)), bad(B, to(edge - 1, 3000)), bad(B, to(9000, 11176 - edge)), bad(B, to(9000, 11177 - edge))], [none, [[], [0]], none, [[], [0]]], 'too near a cushion');
  eq(bad(B, { k: 'track', at: [[0, 0], [9000, 9000]] }), none, 'it may start in a corner');
  eq(bad(B, line('gate', 7000), to(9000, 7200)), [[], [1]]); eq(bad(B, { k: 'post', at: [[9000, 7000]] }, to(9000, 7500)), [[], [1]]); eq(bad(B, { k: 'post', at: [[9000, 7000]] }, to(9000, 7506)), none);
  eq(bad(B, to(9000, 7000), to(9000, 7571)), [[], [0, 1]]); eq(bad(B, to(9000, 7000), to(9000, 7572)), none); eq(bad(B, { k: 'track', at: [[15000, 9000], [9000, 7000]] }, { k: 'track', at: [[9000, 7000], [3000, 7000]] }), none, 'one may start where another ends');
});

test('a rounded stroke is in whole units and rounds to itself', () => forAll(1000, d => {
  const r = d.real(0, 0.5), t = d.real(0, 7), shot = { ang: d.real(-20, 20), speed: d.real(0.05, 12), a: r * Math.cos(t), b: r * Math.sin(t), ...(d.bool() && { elev: d.real(0, 1.4) }) }, s = roundShot(shot);
  assert.deepStrictEqual(roundShot(s), s);
  const near = (v, w, by) => assert(Math.abs(v - w) <= by / 2 * 1.0001, `${v} from ${w}`), turn = 2 * Math.PI, off = (s.ang - shot.ang) / turn;
  near(off - Math.round(off), 0, 2 ** -24); near(s.speed, shot.speed, 1e-3); near(s.a, shot.a, 1e-3); near(s.b, shot.b, 1e-3); near(s.elev, shot.elev ?? 0, 1e-4);
  assert(s.ang >= 0 && s.ang < turn);
  assert(!Object.values(s).some(v => Object.is(v, -0)), 'no minus zero: a code cannot hold one');
}));
