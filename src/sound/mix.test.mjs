// Run: npm test   (checks the table sounds: loudness and take follow impact speed, the break stays under the voice cap)
import assert from 'node:assert';
import { breakSpot, CUE, rack, strike } from '../physics/engine.ts';
import { advance, newLook } from '../render/balls.ts';
import { climb, CROWD, hear, hit, mixFrame, strength, strikeHit, TAKES, VOICES } from './mix.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

{ assert.strictEqual(strength('clack', 0.01), -1); assert.strictEqual(strength('clack', 100), 1);
  assert(strength('clack', 0.5) < strength('clack', 2));
  const soft = strikeHit(0.5), hard = strikeHit(CUE.maxSpeed);
  assert(soft.gain < hard.gain && soft.take <= hard.take && hard.gain === 1 && hard.take === TAKES.cue - 1);
  assert.strictEqual(strikeHit(0.05), null);
  ok('louder and harder takes for faster hits; too soft is silent'); }

{ const semis = [0, 1, 2, 3, 4, 5, 6, 14].map(n => Math.round(1200 * Math.log2(climb(n))) / 100);
  assert.deepStrictEqual(semis, [0, 1.5, 3, 4.5, 6, 7.5, 7.5, 7.5]);
  assert.deepStrictEqual(mixFrame([{ ...hit('pocket', 0.5, 4, 3, 3), rate: climb(2) }]).map(h => h.rate), [climb(2)]);
  ok('a pot climbs with the visit, to a cap, and the mix keeps its rate'); }

{ const a = hit('clack', 0.5, 0, 1, 0), b = hit('clack', 0.5, 0, 1, 1), top = hit('clack', 1, 0, 1, 1);
  assert.notStrictEqual(a.take, b.take); assert.strictEqual(a.gain, b.gain); assert(top.take < TAKES.clack && top.take >= 0);
  ok('equal hits alternate takes, never past the last'); }

{ const same = [hit('clack', 0.2, 0, 7, 0), hit('clack', 0.6, 3, 7, 0)], m = mixFrame(same);
  assert.strictEqual(m.length, 1); assert.strictEqual(m[0].at, 0); assert.strictEqual(m[0].gain, same[1].gain);
  ok('one pair in one frame is one clack: the loudest, at the first touch'); }

// The cue ball (1 m/s along x, 2 along y) touches ball 1 along x and ball 2 along y in one step.
{ const ball = (x, y) => ({ x, y, on: true }), B = [ball(0, 0), ball(0.06, 0), ball(0, 0.06)], pre = new Float64Array(12), out = []; pre[0] = 1; pre[1] = 2;
  hear([{ t: 'bb', a: 0, b: 1 }, { t: 'bb', a: 2, b: 0 }], pre, B, 3, out); const m = mixFrame(out);
  assert.deepStrictEqual(m.map(h => [h.k, h.at, +h.gain.toFixed(6)]), [2, 1].map(v => ['clack', 3, +hit('clack', strength('clack', v), 3, 0, 0).gain.toFixed(6)]));
  ok('two balls hit at once are two clacks, each as loud as its closing speed'); }

{ const m = mixFrame(Array.from({ length: CROWD }, (_, i) => hit('clack', i === 1 ? 0.9 : 0.3, 20 - i, i, 0))); // the loudest is not the first
  assert.deepStrictEqual(m.map(h => [h.k, h.at, +h.gain.toFixed(6)]), [['cluster', 21 - CROWD, +hit('clack', 0.9, 0, 0, 0).gain.toFixed(6)]]);
  ok('a crowd of clacks is one cluster, as loud as its loudest, at its first'); }

// A real break, frame by frame as the game makes them (16 ms frames).
{ const [x, y] = breakSpot(), B = [[0, x, y], ...rack(8)].map(([, bx, by]) => ({ x: bx, y: by, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }));
  const look = newLook(B); strike(B[0], { ang: 0.013, speed: CUE.breakSpeed, a: 0, b: 0 });
  let run = true, frames = 0, played = [], pots = 0, cluster = 0;
  while (run && frames < 2000) {
    const hits = []; let k = 0;
    run = advance(B, look, 16, run, ev => { hear(ev, look.pre, B, k++, hits); pots += ev.filter(e => e.t === 'pocket').length; });
    const m = mixFrame(hits); frames++;
    assert(m.length <= VOICES); for (const h of m) assert(h.at >= 0 && h.at < 16 && h.gain > 0 && h.gain <= 1 && h.take >= 0 && h.take < TAKES[h.k]);
    if (m.some(h => h.k === 'cluster')) cluster++;
    played.push(...m);
  }
  assert(cluster >= 1, 'the break is heard as a cluster');
  assert(played.filter(h => h.k === 'pocket').length <= pots);
  assert(played.filter(h => h.k === 'clack').length > 3, 'later contacts are single clacks');
  ok(`a break: ${played.length} sounds over ${frames} frames, a cluster, never over ${VOICES} a frame (crowd ${CROWD})`); }
