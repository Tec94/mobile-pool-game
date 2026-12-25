// The free table's text code: version 1 of the table format, docs/workshop-format.md, as far as release 1 goes (balls
// only), and the rounding of a stroke to the format's units. In exact.test.mjs's list of files that may use only the
// engine's exact maths.
import type { Shot } from '../physics/engine.ts';
import { maySit, type Spot } from '../rules/rules.ts';

// base64url by hand: the phone's JS engine may have no atob or btoa.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function toText(bytes: number[]) {
  let out = '', v = 0, n = 0;
  for (const b of bytes) { v = v << 8 | b; n += 8; while (n >= 6) { n -= 6; out += ABC[v >> n & 63]; } v &= 63; }
  return n ? out + ABC[v << 6 - n & 63] : out;
}
function toBytes(text: string) { // a letter that is not base64url gives some wrong byte: readCode compares the whole text
  const out: number[] = []; let v = 0, n = 0;
  for (const c of text) { v = (v & 255) << 6 | ABC.indexOf(c) & 63; n += 6; if (n >= 8) { n -= 8; out.push(v >> n & 255); } }
  return out;
}

const TAIL = [0, 255, 0, 255, 1, 0, 0, 0, 0, 0, 0, 0]; // no pieces; the goal "free table" (kind, ball, pocket, shots, zone x y r); no strokes
export const codeOf = (T: Spot[]) => toText([1, 8, T.length, ...T.flatMap(([id, x, y]) => [id, x & 255, x >> 8, y & 255, y >> 8]), ...TAIL]); // format 1, the 8 ft table
// null = not a layout this release can lay. A good code is the very text codeOf writes for its balls, so the last test
// refuses every other format, table size, goal, piece, stroke, cut and leftover at once.
export function readCode(code: string): Spot[] | null {
  const d = toBytes(code), T = Array.from({ length: d[2] ?? 0 }, (_, i): Spot => { const [id, a, b, c, e] = d.slice(3 + 5 * i, 8 + 5 * i); return [id, a | b << 8, c | e << 8]; });
  const ok = T.length > 0 && T.every(([id, x, y], i) => (i ? id >= 1 && id <= 15 : id === 0) && T.findIndex(b => b[0] === id) === i && maySit(T, i, x, y));
  return ok && codeOf(T) === code ? T : null;
}

// A stroke in the format's whole units: aim 1/2^24 turn, speed mm/s, tip 1/1000, lift 1/10000 rad. The free table strikes
// with this, so a replay is the stroke that was played. + 0: no minus zero, which a code cannot hold.
export function roundShot(s: Shot): Shot {
  const turn = 2 * Math.PI, N = 16777216, whole = (v: number, k: number) => (Math.round(v * k) + 0) / k;
  return { ang: ((Math.round(s.ang / turn * N) % N + N) % N) / N * turn, speed: whole(s.speed, 1000), a: whole(s.a, 1000), b: whole(s.b, 1000), elev: whole(s.elev ?? 0, 10000) };
}
