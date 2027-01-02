// Run: npm test   (checks the frame pacing: frames are made ahead at the display's rate and shown one per refresh)
import assert from 'node:assert';
import { forAll } from '../forall.mjs';
import { AHEAD, frameOf, leadOf, newPace, nextFrame, refresh, spent } from './pace.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

// The app's two loops: the JS thread makes frames when it runs (at the times in `js`), the display refreshes every `hz`.
function play(frame, hz, js, until) {
  const p = newPace(frame), shown = [], gaps = []; let q = [], left = 0, made = 0, dry = 0, skipped = 0, last = -1, t = 0;
  for (let v = 0; v * hz <= until; v++) {
    const now = v * hz;
    for (; js.length && js[0] <= now; js.shift()) for (let k = 0, ms; k < 4 && (ms = nextFrame(p, js[0])); k++) q.push({ pic: (t += ms), ms: p.frame });
    const r = refresh(q, left, v ? hz : 0); q = r.rest; left = r.left; skipped += r.skipped; dry += r.dry ? 1 : 0;
    if (r.show !== null) { if (last >= 0) gaps.push(now - last); last = now; shown.push(r.show); made++; }
  }
  return { shown, gaps, dry, skipped, t, waiting: q.reduce((a, s) => a + s.ms, 0) };
}
const every = (step, until, jitter = () => 0) => Array.from({ length: Math.floor(until / step) }, (_, i) => i * step + jitter(i));

{ // 60 Hz display, JS thread up to 20 ms late: every refresh still gets one frame, 16 or 17 ms of play further on.
  const r = play(1000 / 60, 1000 / 60, every(1000 / 60, 2000, i => [0, 20, 3, 14, 7][i % 5]), 2000);
  assert(r.gaps.every(g => Math.abs(g - 1000 / 60) < 1e-6), 'a frame on every refresh');
  assert(r.shown.every((s, i) => i === 0 || [16, 17].includes(s - r.shown[i - 1])), 'each frame is one refresh of play further on');
  assert.equal(r.skipped, 0);
  ok('a late JS thread does not miss a refresh');
}
{ // 120 Hz display and frames, JS thread woken 60 times a second: two frames a wake, still one per refresh.
  const r = play(1000 / 120, 1000 / 120, every(1000 / 60, 2000, i => [0, 6][i % 2]), 2000);
  assert(r.gaps.every(g => Math.abs(g - 1000 / 120) < 1e-6), 'a frame on every refresh');
  assert(r.shown.every((s, i) => i === 0 || [8, 9].includes(s - r.shown[i - 1])), '8 or 9 ms of play a frame');
  ok('120 frames a second from a JS thread that wakes 60 times a second');
}
{ // Play keeps to real time: frames for 120 Hz on a display at 60 Hz (Low Power Mode) show every second frame.
  const r = play(1000 / 120, 1000 / 60, every(1000 / 60, 2000), 2000);
  assert(Math.abs(r.shown.at(-1) - 2000) < 2 * AHEAD, `2 s of display shows 2 s of play, got ${r.shown.at(-1)}`);
  assert(r.skipped > 100, 'the frames between are skipped');
  ok('a display slower than the frames skips frames, play keeps to real time');
}
{ // Frames at 60 on a display at 120 stay on screen for two refreshes.
  const r = play(1000 / 60, 1000 / 120, every(1000 / 60, 1000), 1000);
  assert(r.gaps.every(g => Math.abs(g - 1000 / 60) < 1e-6), 'one frame each two refreshes');
  ok('a display faster than the frames holds each frame');
}
{ // The JS thread stops for 300 ms: the display runs dry, then play continues from where it stopped, with no burst.
  const r = play(1000 / 60, 1000 / 60, every(1000 / 60, 2000).filter(t => t < 500 || t > 800), 2000);
  assert(r.dry > 10, 'the display ran dry');
  assert(r.shown.every((s, i) => i === 0 || s - r.shown[i - 1] <= 17), 'no play is skipped after the stall');
  assert(r.waiting <= AHEAD + 2 * 1000 / 60, `the frames that wait do not grow after the stall, ${r.waiting} ms`);
  const short = play(1000 / 60, 1000 / 60, every(1000 / 60, 2000).filter(t => t < 500 || t > 590), 2000);
  assert(short.waiting <= AHEAD + 2 * 1000 / 60, `nor after a stall of 90 ms, ${short.waiting} ms`);
  ok('a stalled JS thread pauses play and does not replay the lost time');
}
{ // A phone that needs 6 ms for a frame cannot make 120 a second: the rate halves once, and not again at 60.
  const p = newPace(1000 / 120); for (let i = 0; i < 40; i++) spent(p, 6);
  assert.equal(p.frame, 1000 / 60);
  ok('the frame rate halves when frames cost too much to make');
}
{ // What sounds and buzzes with a frame waits for it: the strike on the first frame, and a hit on any frame after it.
  for (const hz of [60, 120]) {
    const dt = 1000 / hz, p = newPace(dt), off = []; let q = [], left = 0;
    for (let v = 0; v < 60; v++) {
      const now = 1000 + v * dt;
      for (let k = 0, ms; k < 4 && (ms = nextFrame(p, now)); k++) q.push({ pic: now + leadOf(p, ms, now), ms: p.frame });
      const r = refresh(q, left, v ? dt : 0); q = r.rest; left = r.left; if (r.show !== null) off.push(now - r.show);
    }
    assert(off.every(o => Math.abs(o) <= 2), `${hz} Hz: on screen ${Math.min(...off)} to ${Math.max(...off)} ms after its lead`);
  }
  ok('the lead of a frame ends as the frame comes on screen');
}
console.log('pacing checks passed');

{ // a display at any common rate gets one frame per refresh: no refresh repeats a frame and none is skipped
  for (const hz of [60, 75, 90, 100, 120, 144, 165, 240]) {
    const dt = 1000 / hz, r = play(frameOf(dt), dt, every(dt, 2000), 2000);
    assert.equal(Math.round(1000 / frameOf(dt)), hz);
    assert.equal(r.gaps.filter(g => Math.abs(g - dt) > 0.01).length, 0, `${hz} Hz: uneven gaps`);
    assert.equal(r.skipped, 0, `${hz} Hz: skipped`);
  }
  ok('frames are made at the display rate, not only 60 or 120');
}
{ // Bounded search, seeds: any display and frame rate, a JS thread with any lateness and stalls. No frame shows twice or out of
  // order, play on screen never runs ahead of the clock, the frames that wait stay few, and a JS thread at most 1.5 frames
  // late at the display's rate costs no refresh (4 frames a wake at most, as in useGameLoop.ts, so 240 Hz needs a wake every second refresh).
  forAll(600, d => {
    const hz = 1000 / d.of([60, 90, 120, 144, 240]), same = d.bool(0.6), frame = same ? frameOf(hz) : 1000 / d.of([60, 90, 120, 240]), wake = d.of([hz, 1000 / 60]), late = d.bool() ? Math.min(20, 1.5 * wake) : d.real(0, 200);
    const from = d.real(0, 2000), stall = d.bool(0.4) ? d.real(50, 900) : 0, js = every(wake, 3000, () => d.real(0, late)).sort((a, b) => a - b).filter(t => t < from || t > from + stall), r = play(frame, hz, js, 3000), at = JSON.stringify({ hz, frame, wake, late, stall });
    assert(r.shown.every((s, i) => !i || s > r.shown[i - 1]), `${at}: a frame shows again`);
    assert(r.waiting <= 2 * AHEAD + 2 * frame + 1e-6, `${at}: ${r.waiting} ms wait`); // 2: a JS thread just under AHEAD late runs the display dry, then makes up the time
    assert(r.t <= 3000 + AHEAD + 2 * frame + 1, `${at}: ${r.t} ms of play made in 3000 ms`);
    r.shown.slice(1).forEach((s, i) => assert(s - r.shown[i] <= r.gaps[i] + 2 * frame + 2, `${at}: ${s - r.shown[i]} ms of play in ${r.gaps[i]} ms`));
    if (same && !stall && late <= 20 && wake <= 2 * frame + 1e-6) assert(r.gaps.every(g => Math.abs(g - hz) < 1e-6) && !r.skipped, `${at}: a refresh with no new frame`);
  });
  ok('play keeps its order and its time under any lateness of the JS thread');
}
