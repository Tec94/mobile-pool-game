// Run: npm test. The table format (docs/workshop-format.md): a layout to its text code and back, every code the reader
// must refuse, and the rounding of a stroke.
import assert from 'node:assert';
import test from 'node:test';
import { P } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { nearSpot } from '../rules/rules.ts';
import { codeOf, readCode, roundShot } from './format.ts';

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

test('codes made by the prototype read to their layouts, and the app writes the same codes', () => {
  for (const [c, T] of MADE) { assert.deepStrictEqual(readCode(c), T); assert.strictEqual(codeOf(T), c); }
});
test('every legal layout reads back the same', () => forAll(300, d => { const T = layout(d), c = codeOf(T); assert.match(c, /^[\w-]+$/); assert.deepStrictEqual(readCode(c), T); }));

test('a damaged code is refused and never throws', () => forAll(300, d => {
  const c = codeOf(layout(d)), b = bytes(c);
  refused(c.slice(0, d.int(0, c.length - 1)), 'cut short'); refused(code(b.slice(0, d.int(0, b.length - 1))), 'whole bytes cut off');
  refused(code([...b, ...Array.from({ length: d.int(1, 9) }, () => d.int(0, 255))]), 'bytes added'); refused(c + d.of(['A', '=', ' ', '\n']), 'text added');
  refused(code([d.of([0, 2, 3, 255]), ...b.slice(1)]), 'a format it does not know'); refused(code([1, d.of([0, 7, 9]), ...b.slice(2)]), 'another table size');
  const i = d.int(0, c.length - 1); refused(c.slice(0, i) + d.of(['+', '/', '=', '%', 'é', '\u{1F3B1}']) + c.slice(i + 1), 'a letter outside base64url');
  refused(Array.from({ length: d.int(0, 80) }, () => String.fromCharCode(d.int(32, d.of([126, 0xffff])))).join(''), 'random text');
}));

test('a code of a table this release cannot play is refused', () => {
  const [c, T] = MADE[0], b = bytes(c), at = 3 + 5 * T.length, put = (i, ...v) => code([...b.slice(0, i), ...v, ...b.slice(i + v.length)]);
  refused(code([...b.slice(0, at), 1, 2, 232, 3, 232, 3, 220, 0, ...b.slice(at + 1)]), 'pieces: a post');
  refused(put(at + 1, 0, 1), 'a goal: pot the 1'); refused(put(at + 1, 1), 'a goal: pot every ball');
  refused(code([...b.slice(0, -1), 1, 0, 0, 0, 232, 3, 0, 0, 0, 0, 0, 0]), 'strokes');
  refused(codeOf([]), 'no balls'); refused(codeOf([[1, 5000, 5000]]), 'no cue ball'); refused(codeOf([[1, 5000, 5000], [0, 9000, 5000]]), 'the cue ball not first');
  refused(codeOf([...T, [1, 9000, 5000]]), 'a number twice'); refused(codeOf([...T, [0, 9000, 5000]]), 'two cue balls'); refused(codeOf([...T, [16, 9000, 5000]]), 'a number over 15');
  refused(codeOf([...T, [2, 19499 + 571, 10225]]), 'two balls that overlap'); refused(codeOf([[0, 100, 5000]]), 'a ball in the cushion');
});

test('a rounded stroke is in whole units and rounds to itself', () => forAll(1000, d => {
  const r = d.real(0, 0.5), t = d.real(0, 7), shot = { ang: d.real(-20, 20), speed: d.real(0.05, 12), a: r * Math.cos(t), b: r * Math.sin(t), ...(d.bool() && { elev: d.real(0, 1.4) }) }, s = roundShot(shot);
  assert.deepStrictEqual(roundShot(s), s);
  const near = (v, w, by) => assert(Math.abs(v - w) <= by / 2 * 1.0001, `${v} from ${w}`), turn = 2 * Math.PI, off = (s.ang - shot.ang) / turn;
  near(off - Math.round(off), 0, 2 ** -24); near(s.speed, shot.speed, 1e-3); near(s.a, shot.a, 1e-3); near(s.b, shot.b, 1e-3); near(s.elev, shot.elev ?? 0, 1e-4);
  assert(s.ang >= 0 && s.ang < turn);
  assert(!Object.values(s).some(v => Object.is(v, -0)), 'no minus zero: a code cannot hold one');
}));
