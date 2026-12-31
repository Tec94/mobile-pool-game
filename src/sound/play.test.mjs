// Run: npm test. The player (play.ts) over a fake audio library: a paused engine is asked to start once, and a library that fails is silent.
import assert from 'node:assert';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// play.ts is an app file: its imports have no .ts, it takes the sounds and the library with require, and it needs React Native.
const RN = 'data:text/javascript,export const Platform = { OS: "ios" }, Image = { resolveAssetSource: () => ({ uri: "x" }) };';
registerHooks({ resolve: (s, c, next) => (s === 'react-native' ? { url: RN, shortCircuit: true } : next(s === '../settings/settings' ? `${s}.ts` : s, c)) });

let n = 0;
async function player({ resume, state = 'suspended', create } = {}) {
  const log = { resumes: 0, starts: 0 }, node = () => ({ gain: { value: 0 }, connect() {}, start() { log.starts++; } });
  log.ctx = { state, currentTime: 0, destination: {}, createGain: node, createBufferSource: node, decodeAudioData: async () => ({}), resume: () => { log.resumes++; return resume(); } };
  class AudioContext { constructor() { create?.(); return log.ctx; } }
  globalThis.require = f => (f === 'react-native-audio-api' ? { AudioContext, AudioManager: { setSystemOptions() {} } } : f);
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
