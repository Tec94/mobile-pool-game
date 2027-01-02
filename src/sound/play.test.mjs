// Run: npm test. The player (play.ts) over a fake audio library: a paused engine is asked to start once, and a library that fails is silent.
import assert from 'node:assert';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// play.ts is an app file: its imports have no .ts, it takes the sounds and the library with require, and it needs React Native.
const RN = 'data:text/javascript,export const Platform = { get OS() { return globalThis.os ?? "ios"; } }, Image = { resolveAssetSource: () => ({ uri: "x" }) }, AppState = { addEventListener: (_, f) => { globalThis.appState = f; } };';
registerHooks({ resolve: (s, c, next) => (s === 'react-native' ? { url: RN, shortCircuit: true } : next(s === '../settings/settings' ? `${s}.ts` : s, c)) });

let n = 0;
async function player({ resume, state = 'suspended', create, observe } = {}) {
  const log = { resumes: 0, starts: 0, nodes: 0 }, node = () => { log.nodes++; return { gain: { value: 0 }, playbackRate: { value: 1 }, connect() {}, start() { log.starts++; (log.rates ??= []).push(this.playbackRate.value); } }; };
  log.ctx = { state, currentTime: 0, destination: {}, createGain: node, createBufferSource: node, decodeAudioData: async () => ({}), resume: () => { log.resumes++; return resume(); } };
  class AudioContext { constructor() { create?.(); return log.ctx; } }
  globalThis.require = f => (f === 'react-native-audio-api' ? { AudioContext, AudioManager: { setSystemOptions() {}, observeAudioInterruptions(on) { log.observed = on; observe?.(); }, addSystemEventListener: (name, f) => { log[name] = type => f({ type }); } } } : f);
  const sound = await import(`./play.ts?${++n}`); // a new copy: play.ts keeps one context for the whole app
  return { log, sound };
}
const hits = Array.from({ length: 10 }, (_, i) => ({ k: 'clack', take: i % 5, gain: 1, at: 0 }));
const settle = () => new Promise(r => setImmediate(r));

test('ten hits on a paused engine ask it to start once; one that never answers is asked again', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const { log, sound } = await player({ resume: () => new Promise(() => {}) }); // a browser before the first touch
  sound.table(hits, 0); sound.tap();
  assert.strictEqual(log.resumes, 1);
  t.mock.timers.tick(501); sound.tap();
  assert.strictEqual(log.resumes, 2);
  t.mock.timers.setTime(500); sound.tap(); // the phone's clock was set back
  assert.strictEqual(log.resumes, 3);
  log.ctx.state = 'running'; await settle(); log.starts = 0; t.mock.timers.tick(501);
  sound.table(hits, 0);
  assert.deepStrictEqual([log.resumes, log.starts], [3, 10], 'running: nothing to ask, and every hit sounds');
});

// An iOS interruption stops the engine and the library still says 'running' (baseLatency 0 tells). Nothing reads the
// graph's 1024 events then, so a node made in that state blocks the JS thread for good once they are full.
const running = async (os, observe) => {
  globalThis.os = os;
  const p = await player({ state: 'running', observe, resume: async () => { await null; if (p.log.refuse) throw new Error('in a call'); p.log.ctx.baseLatency = 0.003; } });
  p.log.ctx.baseLatency = 0.003; p.sound.tap(); await settle(); // the sounds are read in
  p.burst = async () => { p.log.resumes = p.log.starts = p.log.nodes = 0; p.sound.table(hits, 0); await settle(); return [p.log.resumes, p.log.starts, p.log.nodes]; };
  assert.deepStrictEqual(await p.burst(), [0, 10, 20], 'it runs');
  return p;
};
const QUIET = [0, 0, 0], PLAYS = [0, 10, 20], ASKS = [1, 0, 0]; // asks to start, sounds, nodes of one burst

test('an interrupted engine gets no sound and no ask, and the library restarts it itself', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const { log, burst } = await running('ios');
  assert.strictEqual(log.observed, true, 'the library sends no event unasked');
  log.ctx.baseLatency = 0; log.interruption('began');
  for (let i = 0; i < 60; i++) { assert.deepStrictEqual(await burst(), QUIET, `second ${i} of the call`); t.mock.timers.tick(1000); }
  log.ctx.baseLatency = 0.003; log.interruption('ended');
  assert.deepStrictEqual(await burst(), PLAYS, 'the first burst after the call');
});

test('an interruption that ends with no restart, or never ends, is asked at the next sound', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const { log, burst } = await running('ios');
  for (const end of [() => log.interruption('ended'), () => globalThis.appState('active')]) {
    log.ctx.baseLatency = 0; log.interruption('began'); globalThis.appState('inactive');
    assert.deepStrictEqual(await burst(), QUIET);
    end();
    assert.deepStrictEqual(await burst(), ASKS); assert.deepStrictEqual(await burst(), PLAYS);
  }
});

test('back in the game with the call still on: a rare ask, until one works', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const { log, burst } = await running('ios');
  log.ctx.baseLatency = 0; log.refuse = true; log.interruption('began'); globalThis.appState('active');
  let asks = 0; for (let i = 0; i < 60; i++) { const [a, ...made] = await burst(); asks += a; assert.deepStrictEqual(made, [0, 0]); t.mock.timers.tick(1000); }
  assert.ok(asks >= 1 && asks <= 6, `${asks} asks in a minute`);
  log.refuse = false; t.mock.timers.tick(10_001);
  assert.deepStrictEqual(await burst(), ASKS); assert.deepStrictEqual(await burst(), PLAYS);
});

// The library tells an end only when it was still to restart (SystemNotificationManager.mm handleInterruptionEnd), so a
// begin can be the last event of a call.
const back = async (t, { burst }) => { // one sound a second, with no further event: the seconds until it plays
  for (let s = 0; s < 300; s++) { if ((await burst())[1]) return s; t.mock.timers.tick(1000); }
  return Infinity;
};
test('a burst that asks before the begin arrives leaves no end to hear: the sound still comes back', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 100_000 });
  const p = await running('ios');
  p.log.ctx.baseLatency = 0; p.log.refuse = true;
  assert.deepStrictEqual(await p.burst(), ASKS, 'the call is on, and JavaScript does not know yet');
  p.log.interruption('began'); t.mock.timers.tick(30_000);
  p.log.refuse = false; // the call ends, with no event
  const s = await back(t, p); assert.ok(s <= 61, `silent for ${s} s after the call`);
});

test('a begin that arrives after the return to the game and has no end: the sound still comes back', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 100_000 });
  const p = await running('ios');
  p.log.ctx.baseLatency = 0; globalThis.appState('active'); p.log.interruption('began');
  const s = await back(t, p); assert.ok(s <= 62, `silent for ${s} s`);
});

test('a library that cannot tell of interruptions still plays, and a stopped engine is still asked', async () => {
  const { log, burst } = await running('ios', () => { throw new Error('no such method'); });
  log.ctx.baseLatency = 0; assert.deepStrictEqual(await burst(), ASKS); assert.deepStrictEqual(await burst(), PLAYS);
});

test('baseLatency 0 is not a stopped engine in a browser (Firefox always) or on Android (just after a start)', async () => {
  for (const os of ['web', 'android']) { const { log, burst } = await running(os); log.ctx.baseLatency = 0; assert.deepStrictEqual(await burst(), PLAYS, os); assert.strictEqual(log.observed, undefined, `${os}: observing would take the audio focus`); }
  delete globalThis.os;
});

test('a start that fails is silent', async () => {
  const { log, sound } = await player({ resume: async () => { throw new Error('no audio'); } });
  sound.tap(); await settle(); // an unhandled rejection would fail the run
  assert.strictEqual(log.resumes, 1);
});

test('a library that cannot make its context leaves the game silent', async () => {
  const { log, sound } = await player({ create: () => { throw new Error('no engine'); } });
  sound.table(hits, 0); sound.tick();
  assert.deepStrictEqual([log.resumes, log.starts], [0, 0]);
});

test('a hit plays at its rate, and at the recorded one with none', async () => {
  const { log, sound } = await player({ state: 'running', resume: async () => {} });
  sound.tap(); await settle(); log.rates = [];
  sound.table([{ k: 'pocket', take: 1, gain: 1, at: 0, rate: 1.25 }, { k: 'pocket', take: 1, gain: 1, at: 0 }], 0);
  assert.deepStrictEqual(log.rates, [1.25, 1]);
});
