// Run: npm test. Ranked shot stats for cheat flags (#260): how far each potted ball's line passed from the pocket's centre.
import assert from 'node:assert/strict';
import test from 'node:test';
import { aimOf, missesOf, ruleOf, suspect } from './accuracy.ts';
import { LIVE } from './fixtures.ts';
import { P, step, strike } from '../physics/engine.ts';
import { POCKETS } from '../ai/shot-ai.ts';

const ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
// The object ball at o, the cue ball 40 cm behind it on its line to the centre of corner pocket 0's window, and a
// ghost-ball aim at a point `off` m to the side of that centre (a thin cut, so next to no throw).
function table(off, o = [0.4, 0.35]) {
  const hx = POCKETS[0].x / 1000, hy = POCKETS[0].y / 1000, l = Math.hypot(hx - o[0], hy - o[1]), u = [(hx - o[0]) / l, (hy - o[1]) / l], c = [o[0] - 0.4 * u[0], o[1] - 0.4 * u[1]];
  const t = [hx - u[1] * off, hy + u[0] * off], m = Math.hypot(t[0] - o[0], t[1] - o[1]);
  const g = [o[0] - 2 * P.R * (t[0] - o[0]) / m, o[1] - 2 * P.R * (t[1] - o[1]) / m];
  return { B: [ball(...c), ball(...o)], shot: { ang: Math.atan2(g[1] - c[1], g[0] - c[0]), speed: 2, a: 0, b: 0 } };
}

test('a ball sent at the pocket\'s centre misses it by next to nothing; one sent to the side of the centre by about that much', () => {
  const centre = table(0), side = table(0.025);
  const [dead] = missesOf(centre.B, centre.shot), [wide] = missesOf(side.B, side.shot);
  assert.ok(dead < 3, `${dead} mm`);
  assert.ok(wide > 15 && wide < 40, `${wide} mm`);
});

test('only a ball the cue ball sent straight in counts: a combination\'s potted ball does not', () => {
  const { B, shot } = table(0), [c, o] = B, front = ball(o.x + (o.x - c.x) / 0.4 * 0.1, o.y + (o.y - c.y) / 0.4 * 0.1); // 10 cm on, on the line
  assert.equal(missesOf([c, front], shot).length, 1, 'alone, the front ball counts');
  assert.deepEqual(missesOf([c, o, front], shot), [], 'played through the other ball, it does not');
});

// The balls a shot pots, so a layout found by search is checked to still play out as its test says.
function potted(B, shot) {
  const S = B.map(b => ({ ...b })), ev = [], out = [];
  strike(S[0], shot);
  for (let k = 0; k < 30000 && (ev.length = 0, step(S, ev)); k++) for (const e of ev) if (e.t === 'pocket') out.push(e.a);
  return out;
}

test('nor a ball another ball touched before the cue ball sent it in, nor one banked in off the cushions', () => {
  // Found by search: the cue ball sends the first ball into the second, then comes round the table and pots it.
  const kissed = [ball(0.4979716019229832, 0.30435675978863463), ball(0.6481235351637582, 0.306127748641245), ball(0.7781428268077517, 0.3232450789414556)];
  const kiss = { ang: 0.15514135515411684, speed: 1.8733744359916888, a: 0, b: 0.34777218995046444 };
  assert.deepEqual(potted(kissed, kiss), [2], 'the layout still plays out so');
  assert.deepEqual(missesOf(kissed, kiss), []);
  // Sent 68 degrees up the table, the ball comes off two cushions into the far corner: its line missed that pocket by 86 cm.
  const a = 68 * Math.PI / 180, o = [0.95, 0.3], banked = [ball(o[0] - 0.3 * Math.cos(a), o[1] - 0.3 * Math.sin(a)), ball(...o)];
  assert.deepEqual(potted(banked, { ang: a, speed: 3, a: 0, b: 0 }), [1], 'the layout still plays out so');
  assert.deepEqual(missesOf(banked, { ang: a, speed: 3, a: 0, b: 0 }), []);
});

test('a match\'s stats by seat: its shots after the break, its clean pots and their misses, and its decision times', () => {
  // LIVE: Alice breaks, Bob picks and plays a shot, Alice plays one from ball in hand. Bob took 4 s and Alice 2 s to shoot.
  const [alice, bob] = aimOf(LIVE.setup, LIVE.log, [[1, 4000], [0, 2000]]);
  assert.deepEqual([alice.shots, bob.shots], [1, 1], 'the break is not a shot here: what it pots is luck');
  assert.deepEqual([alice.n, alice.t, alice.t2, bob.n, bob.t, bob.t2], [1, 2, 4, 1, 4, 16], 'seconds, and their squares');
  for (const s of [alice, bob]) assert.ok(s.pots <= s.shots && s.off >= 0 && s.off2 >= 0);
  const [, unknown] = aimOf(LIVE.setup, LIVE.log, [[1, NaN], [0, 2000]]);
  assert.deepEqual([unknown.n, unknown.t], [0, 0], 'a time the server did not know is left out');
});

// A player's stats from n shots of the kind table() lays, the object ball somewhere new each time, each sent `aim()` m to
// the side of the pocket's centre: the misses the engine gives, summed as aimOf sums them.
function player(n, aim, seed = 1) {
  let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const a = { shots: 0, pots: 0, off: 0, off2: 0, n: 0, t: 0, t2: 0 };
  for (let i = 0; i < n; i++) {
    const { B, shot } = table(aim(rnd), [0.3 + rnd() * 0.4, 0.3 + rnd() * 0.3]);
    a.shots++;
    for (const x of missesOf(B, shot)) { a.pots++; a.off += x; a.off2 += x * x; }
  }
  return a;
}
const gauss = rnd => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const thinks = (a, secs) => ({ ...a, n: secs.length, t: secs.reduce((s, x) => s + x, 0), t2: secs.reduce((s, x) => s + x * x, 0) });
const human = Array.from({ length: 60 }, (_, i) => 3 + (i * 7919 % 13)); // 3 to 15 s

test('pots sent dead centre every time are flagged; a person\'s spread is not, nor a perfect run too short to tell', () => {
  const aimbot = player(60, () => 0), person = player(60, rnd => 0.02 * gauss(rnd));
  assert.ok(aimbot.pots >= 50 && person.pots >= 50, `${aimbot.pots} ${person.pots} pots`);
  assert.equal(suspect(thinks(aimbot, human)), true);
  assert.equal(suspect(thinks(person, human)), false);
  assert.equal(suspect(thinks(player(45, () => 0), human)), false, 'under 50 pots');
});

test('decisions too quick or too even are flagged, given enough of them', () => {
  const none = player(0, () => 0);
  assert.equal(suspect(thinks(none, human)), false);
  assert.equal(suspect(thinks(none, Array(60).fill(0.6))), true, 'every shot in 0.6 s');
  assert.equal(suspect(thinks(none, Array.from({ length: 60 }, (_, i) => 6 + (i % 2) * 0.1))), true, 'every shot in 6 s, give or take 0.05');
  assert.equal(suspect(thinks(none, Array(40).fill(0.6))), false, 'too few to tell');
});

test('the rule\'s thresholds come from the FLAG_RULE secret over the defaults; a bad one keeps the defaults', () => {
  const person = thinks(player(60, rnd => 0.02 * gauss(rnd)), human);
  assert.equal(suspect(person, ruleOf('{"miss": 1000}')), true, 'a looser line flags the spread too');
  assert.equal(suspect(person, ruleOf('{"miss": 1000, "pots": 1000}')), false);
  for (const bad of [undefined, '', 'not json', '{"miss": "1000"}', '[1]', 'null']) assert.deepEqual(ruleOf(bad), ruleOf(), String(bad));
});
