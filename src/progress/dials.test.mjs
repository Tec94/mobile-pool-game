// Run: npm test   (trick dials: each place that held a trick constant reads it from the cue's level; economy.ts build.parametrise)
import assert from 'node:assert';
import test from 'node:test';
import { P, rack, simulate, step, strike } from '../physics/engine.ts';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { CUE_IDS, CUES, cueCard, guideScale, lowTip, specs, stick } from './cues.ts';
import { CUE_LEVELS, LEVELS } from './economy.ts';
import { statsAt } from './levels.ts';
import { maxStats } from './mastery.ts';
import { newLedger, shotPay } from './pay.ts';
import { mog, mogLine, newBrake, newPast, spendBrake, spendPast, trickFor } from './tricks.ts';

const g8 = { ...newGame(8), phase: 'play', hand: null, solids: 0, balls: [1, 2, 8, 9, 10] };
const pips = l => [...l.text].filter(c => c === '●').length; // the HUD line's uses left: its full pips
const hud = (own, lv, ledger = newLedger(), racked = false) => { const t = trickFor(own, 'aim', false, lv); if (racked) t.rack('aim'); return t.line(g8, ledger, true); };
const uses = (own, lv) => [pips(hud(own, lv)), pips(hud(own, lv, undefined, true))]; // at the start of the match and of a new rack
// The Whisper: the hardest pull Soft hands saves, played through the match's ruling.
const g9 = { ...newGame(9), phase: 'play', hand: null, balls: [1, 2, 9] }, tap = { ...newRec(), first: 1, railAfter: false };
const softest = lv => Math.max(...Array.from({ length: 40 }, (_, i) => i / 100).filter(pull => { const t = trickFor('whisper', 'aim', false, lv); t.k.pulled = pull; return !t.rule(g9, tap, false).foul; }));
const pay = (lv, p) => shotPay({ pRef: 0.9, tour: 1000, level: lv, ...p }).xp / 10000; // tour: no rounding to speak of
const num = t => +/-?\d+(\.\d+)?/.exec(t.replace('−', '-'))[0];
// What the game shows and plays for each dial, read where the player meets it. Every value is the dial's, or one the
// probe turns into it.
const PROBES = {
  'newSoft().left': lv => uses('whisper', lv),
  SOFT: lv => [...trickFor('whisper', 'aim', false, lv).rail(p => p, () => 0).marks(), softest(lv)],
  'newFlukes().left': lv => [...uses('nonchalant', lv), +/(\d+) flukes/.exec(hud('nonchalant', lv).label)[1]],
  'newOmen().left': lv => [...uses('seer', lv), num(hud('seer', lv).label)],
  'newPast().left': lv => [...uses('hindsight', lv), num(hud('hindsight', lv).label)],
  'newBrake().left': lv => [...uses('airbrake', lv), num(hud('airbrake', lv).label)],
  BRAKE_MAX: lv => { const t = trickFor('airbrake', 'aim', false, lv); t.k.brake.armed = true; return [t.power(1, g8, 0), ...t.rail(p => p, () => 0).marks(), num(brakeArmed(lv)) / 100]; },
  'shotPay(): Aura step 0.25': lv => [num(hud('aura', lv, { ...newLedger(), aura: { run: 1, owed: false } }).text) - 1, pay(lv, { cue: 'aura', aura: 2 }) - 1],
  'shotPay(): Aura cap 20': lv => [pay(lv, { cue: 'aura', aura: 1000 })],
  'mog(): behind 2': lv => [mog(-1, lv).power, 5 + num(mogLine(-1, lv).text), num(mogLine(-1, lv).label)],
  'mog(): ahead 8': lv => [mog(1, lv).power, 5 + num(mogLine(1, lv).text), num(mogLine(1, lv).label)],
  'vs(): twig 1.5': lv => [pay(lv, { cue: 'twig' })],
  'shotPay(): For show other pots "/ 2"': lv => [pay(lv, { cue: 'performative', show: true })],
  'shotPay(): For show "2 * usual"': lv => [pay(lv, { cue: 'performative', show: true, type: 'bank' }) / 1.25],
  OVER: lv => { const t = trickFor('ram', 'aim', false, lv); return [t.power(1, g8, 0), 1 / t.rail(p => p, () => 0).marks()[0]]; },
  'stick(): Flywheel glide 0.71': lv => [stick('gyro', false, undefined, true, lv).glide],
  'stick(): Serpentine curl 1.5': lv => [stick('coil', false, undefined, true, lv).curl],
  'guideScale(): 0.85': lv => [guideScale('surveyor', lv)],
  LOW_TIP: lv => [lowTip(lv)],
  'maxStats(): the other 2 stats 5': lv => [maxStats('aim', lv).power, maxStats('power', lv).spin],
};
const brakeArmed = lv => { const t = trickFor('airbrake', 'aim', false, lv); t.k.brake.armed = true; return t.line(g8, newLedger(), true).label; };
const near = (a, b) => a.every(x => Math.abs(x - b) < 1e-3);
const steps = CUE_IDS.flatMap(id => CUE_LEVELS[id].levels.map((l, i) => ({ id, n: i + 2, ...l })).filter(l => l.type === 'trick'));

test('every trick step plays and shows its "to" at its level and its "from" below it, where the player meets it', () => {
  for (const { id, n, constant, from, to } of steps) {
    const probe = PROBES[constant];
    assert.ok(probe, `${id}: no probe reads ${constant}`);
    assert.ok(near(probe(n), to), `${id} at level ${n}: ${constant} reads ${probe(n)}, not ${to}`);
    assert.ok(near(probe(n - 1), from), `${id} at level ${n - 1}: ${constant} reads ${probe(n - 1)}, not ${from}`);
  }
});

// The counted tricks, spent the way the game spends them until it refuses: the uses one rack gives at a level.
const softUses = lv => { const t = trickFor('whisper', 'aim', false, lv); t.k.pulled = 0.1; let n = 0; for (let i = 0; i < 9; i++, t.turn('aim'), t.turn('aim')) if (!t.rule(g9, tap, false).foul) n++; return n; };
const spendUntilRefused = (s, spend) => { let n = 0; for (; s.left > 0 && n < 9; n++) s = spend(s); return n; }; // the game acts only while a use is left
const SPENT = {
  'newSoft().left': softUses,
  'newPast().left': lv => spendUntilRefused({ ...newPast(lv), was: null }, spendPast),
  'newBrake().left': lv => spendUntilRefused(newBrake(lv), spendBrake),
};
test('each counted trick acts its dial\'s number of times a rack at its level, and is refused the next', () => {
  for (const { id, n, constant, from, to } of steps.filter(s => SPENT[s.constant])) {
    assert.strictEqual(SPENT[constant](n), to, `${id} at level ${n}: ${constant}`);
    assert.strictEqual(SPENT[constant](n - 1), from, `${id} at level ${n - 1}: ${constant}`);
  }
});

test('the card\'s text changes at every trick step and at no other level', () => {
  for (const id of CUE_IDS) for (let n = 2; n <= LEVELS.max; n++) {
    const text = lv => { const c = cueCard(id, lv); return [c.does, c.cost, c.note].join('|'); };
    assert.strictEqual(text(n) !== text(n - 1), CUE_LEVELS[id].levels[n - 2].type === 'trick', `${id} level ${n}: ${text(n)}`);
  }
});

test('every cue\'s card says what it does and what it costs, at every level', () => { // the roster's type leaves both to TEXT
  for (const id of CUE_IDS) for (const lv of [1, LEVELS.max]) for (const k of ['does', 'cost']) assert.ok(typeof cueCard(id, lv)[k] === 'string' && cueCard(id, lv)[k].trim(), `${id} at level ${lv}: no ${k}`);
});

test('the Whisper\'s card says how far its softest saved shot rolls, to the half metre the engine rolls it', () => {
  for (const lv of [1, LEVELS.max]) {
    const c = stick('whisper', false, statsAt('whisper', lv)), B = [{ x: 0.3, y: P.W / 2, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }];
    strike(B[0], { ang: 0, speed: softest(lv) * c.maxSpeed, a: 0, b: 0 }, c); for (let i = 0; i < 100000 && step(B, []); i++);
    const said = +/about ([\d.]+) m/.exec(cueCard('whisper', lv).note)[1];
    assert.ok(Math.abs(said - (B[0].x - 0.3)) <= 0.25, `level ${lv}: the card says ${said} m, the engine rolls ${(B[0].x - 0.3).toFixed(2)} m`);
  }
});

test('the Surveyor\'s card: its guide is longer at each milestone', () => {
  const cm = lv => specs('surveyor', CUES.surveyor, lv).guideCm;
  assert.ok(cm(6) < cm(7) && cm(9) < cm(10) && cm(1) === cm(6), `${cm(1)} ${cm(7)} ${cm(10)}`);
});

test('outside a match against the AI the stick plays its first value: no dial', () => {
  for (const id of ['gyro', 'coil']) assert.deepStrictEqual(stick(id, false, undefined, false, LEVELS.max), stick(id), `${id}: off`);
});

// economy.json build.tests 1 and 2: the top values of the two dials that act on the engine.
test('Overdrive at its top value: 400 seeded full-pull shots into seeded racks leave no ball off the table', () => {
  const top = LEVELS.max, cue = stick('ram', false, statsAt('ram', top), true, top), speed = trickFor('ram', 'aim', false, top).power(1, g8, 0) * cue.maxSpeed;
  assert.ok(speed > cue.maxSpeed * 1.2, `the full pull is past the level 1 top: ${speed} m/s`);
  let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), { L, W, R } = P;
  for (let n = 0; n < 400; n++) {
    const B = rack(n % 2 ? 9 : 8, undefined, undefined, Math.imul(n + 1, 2654435761) | 0).map(s => mk(s[1], s[2]));
    let c; do c = mk(R + rnd() * (L - 2 * R), R + rnd() * (W - 2 * R)); while (B.some(b => Math.hypot(b.x - c.x, b.y - c.y) < 2 * R + 1e-4));
    const to = B[Math.floor(rnd() * B.length)], m = rnd() * cue.tipLimit, t = rnd() * 2 * Math.PI; // a ball of the rack, any tip, raised up to the 4 degrees Overdrive allows
    const r = simulate([c, ...B], { ang: Math.atan2(to.y - c.y, to.x - c.x), speed, a: m * Math.cos(t), b: m * Math.sin(t), elev: cue.minElev + rnd() * (4 * Math.PI / 180 - cue.minElev) }, cue, 60000);
    assert.ok(r.settled && !r.off.length, `shot ${n}: ${r.settled ? `balls ${r.off} off the table` : 'did not settle'}`);
  }
});

test('Serpentine at its top value: the drift at 10 and 30 degrees of raise is finite, grows with raise and past level 1\'s, and the shot settles', () => {
  const drift = (lv, deg) => {
    const cue = { ...stick('coil', false, statsAt('coil', lv), true, lv), squirt: 0 }, B = [{ x: 0.5, y: P.W / 2, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }];
    strike(B[0], { ang: 0, speed: 2, a: 0.3, b: 0, elev: deg * Math.PI / 180 }, cue);
    let y = NaN, i = 0; for (; i < 60000 && step(B, []); i++) if (Number.isNaN(y) && B[0].x >= 1.5) y = B[0].y - P.W / 2;
    assert.ok(i < 60000, `level ${lv} at ${deg} degrees: the shot settles`);
    return y;
  };
  const top = [drift(LEVELS.max, 10), drift(LEVELS.max, 30)], one = [drift(1, 10), drift(1, 30)];
  assert.ok(top.every(Number.isFinite) && Math.abs(top[1]) > Math.abs(top[0]), `drift ${top}`);
  assert.ok(top.every((d, i) => Math.abs(d) > Math.abs(one[i])), `more than level 1's: ${top} against ${one}`);
});
