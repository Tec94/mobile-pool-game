// Run: npm test. The results sheet and the case opening near to how an iPhone runs them: each scene is rendered once, and
// every worklet it hands to Reanimated runs from its code string, in a bare scope, from the scene's start to its end. A phone
// closes the app when one throws; the web runs the plain functions and shows nothing. What moves must also be what those give.
// Not the phone itself: node runs the strings, not Hermes; effects do not run, so the test moves the clock; iOS only. The
// worklets a tap starts (a skip, a claim) do not run here: src/ui/worklets.test.mjs reads them.
import assert from 'node:assert';
import fs from 'node:fs';
import Module, { createRequire } from 'node:module';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const babel = require('@babel/core'), ts = require('typescript'), preset = require.resolve('babel-preset-expo', { paths: [require.resolve('expo')] });
globalThis.__DEV__ = false; process.env.NODE_ENV = 'production';

// Reanimated in so far as the scenes ask it: a shared value, and the worklets they hand over. A scene that asks for more is not wrong: add it here.
const only = (name, has) => new Proxy(has, { get: (o, k) => { if (k in o || typeof k === 'symbol' || k === 'then') return o[k]; throw Error(`the stand-in of scenes.test.mjs for ${name} lacks ${k}: add it`); } });
class Shared { constructor(v) { this.v = v; } get() { return this.v; } set(v) { this.v = v; } get value() { return this.v; } set value(v) { this.v = v; } }
let calm = false, handed = [];
const hand = kind => (...fs) => { handed.push([kind, ...fs.filter(f => typeof f === 'function')]); return {}; };
const any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === '__esModule' || k === 'then' ? undefined : any), apply: () => any, construct: () => any });
const web = require('react-native-web');
const STAND = {
  'react-native': { ...web, Platform: { OS: 'ios', select: o => o.ios ?? o.default }, useWindowDimensions: () => ({ width: 844, height: 390, scale: 3, fontScale: 1 }) }, 'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }) },
  '@shopify/react-native-skia': new Proxy({}, { get: (_, k) => (k === 'Skia' ? any : () => null) }), // its components draw nothing
  'react-native-worklets': only('react-native-worklets', { scheduleOnRN() {}, scheduleOnUI() {} }),
  'react-native-reanimated': only('react-native-reanimated', { __esModule: true, default: { ...web, createAnimatedComponent: c => c }, ReduceMotion: { Never: 'never' }, cubicBezier: () => '', cancelAnimation() {}, withTiming: v => v, withSequence: (...v) => v.at(-1),
    useSharedValue: v => new Shared(v), useReducedMotion: () => calm, useAnimatedStyle: hand('style'), useAnimatedProps: hand('props'), useAnimatedReaction: hand('reaction'),
    Easing: only('Easing', { get bezierFn() { return require('react-native-reanimated/src/Bezier.ts').Bezier; }, linear: x => x }) }),
};
const OURS = [STAND['react-native-reanimated'], STAND['react-native-reanimated'].Easing, STAND['react-native-worklets']];
const load = Module._load; Module._load = function (id, ...a) { return STAND[id] ?? (/^(expo-|react-native-(?!web|reanimated\/))/.test(id) ? any : load.call(this, id, ...a)); };
Module._extensions['.wav'] = m => { m.exports = ''; };
// Compiled as Metro does, but the parts with no screen by TypeScript alone, which is far quicker: a worklet of theirs fails here as no worklet.
for (const ext of ['.ts', '.tsx']) Module._extensions[ext] = (m, file) => {
  const text = fs.readFileSync(file, 'utf8');
  m._compile(!/src.(ai|physics|rules|shot)./.test(file) ? babel.transformSync(text, { filename: file, presets: [preset], babelrc: false, configFile: false, envName: 'production', caller: { name: 'metro', platform: 'ios', bundler: 'metro', engine: 'hermes', isDev: false } }).code
    : ts.transpileModule(text, { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, file);
};

// A worklet as the UI thread has it: its code string in a scope with nothing of the app. A plain function there throws when called.
const bare = vm.createContext({}), phones = new Map();
const over = v => {
  if (v === null || v instanceof Shared || OURS.includes(v) || (typeof v !== 'object' && typeof v !== 'function')) return v;
  if (phones.has(v)) return phones.get(v);
  if (typeof v !== 'function') { const o = Array.isArray(v) ? [] : {}; phones.set(v, o); for (const k in v) o[k] = over(v[k]); return o; }
  if (!v.__workletHash) return OURS.some(o => Object.values(o).includes(v)) ? v : () => { throw Error(`${v.name || 'a plain function'} is not a worklet`); };
  const self = {}, f = vm.runInContext(v.__initData.code, bare).bind(self); phones.set(v, f); self.__closure = (v.__closure ?? []).map(over); return f;
};

// The scene's clock and its end, as the scene asks useClock for them.
const play = require('./play.tsx'), useClock = play.useClock; let clock, end;
play.useClock = ms => (end = ms, clock = useClock(ms));
const { createElement } = require('react'), { renderToString } = require('react-dom/server'), { Results } = require('../MatchHud.tsx'), { ChestOpen } = require('./ChestOpen.tsx');
// The cases of Gallery.tsx: a win with and without a level-up and drops, a loss, a case with coins for the wallet, a case with a new cue.
const rows = [{ label: 'Match win', xp: 120, coins: 80, twice: true }, { label: 'Shots', xp: 86, coins: 42 }], drops = [{ kind: 'piece', id: 'banker', n: 3, rarity: 1 }, { kind: 'case', case: 'soft', n: 1 }];
const match = (gold, from, more) => createElement(Results, { rules: { game: 8 }, kind: 'Quick match', title: 'The match', gold, score: [3, 1], names: ['You', 'Regular'], pay: { rows, total: { xp: 206, coins: 122 } }, level: { from, to: from + 206 }, ...more });
const chest = (id, got) => createElement(ChestOpen, { case: id, drops: got, wallet: { coins: 12480, diamonds: 35 }, onDone() {} });
const SCENES = { win: match(true, 2050), 'win, level up, drops': match(true, 2380, { drops }), 'win, no pay': match(true, 2050, { pay: undefined }), loss: match(false, 2050),
  'soft case': chest('soft', [{ kind: 'coins', n: 240 }, { kind: 'piece', id: 'ironwood', n: 4, rarity: 0 }]), 'tour case, new cue': chest('tour', [{ kind: 'coins', n: 1000 }, { kind: 'diamonds', n: 10 }, { kind: 'wild', n: 2, rarity: 3 }, { kind: 'cue', id: 'seer', n: 1, rarity: 3 }]) };
let runs = 0;
for (calm of [false, true]) for (const [scene, el] of Object.entries(SCENES)) {
  handed = []; clock = undefined;
  const html = renderToString(el);
  assert(html.length > 1000 && handed.length > 5 && clock && end > 0, `${scene}: ${handed.length} worklets, a clock to ${end}`);
  const looks = [], all = handed.map(([kind, f, react]) => [kind, f, over(f), react && over(react)]);
  for (let ms = 0; ms < end + 50; ms += 50) {
    clock.set(Math.min(ms, end)); const look = []; looks.push(look);
    for (const [kind, plain, phone, react] of all) {
      const at = `${scene}${calm ? ', reduced motion' : ''}, ${ms} ms, ${kind} ${plain.name}`; let now;
      try { now = phone(); react?.(now, null); react?.(now, kind === 'reaction' && typeof now === 'number' ? now - 50 : !now); } catch (e) { throw Error(`${at}: ${e.message}`, { cause: e }); }
      assert.deepEqual(JSON.parse(JSON.stringify(now)), JSON.parse(JSON.stringify(plain())), at); runs++; look.push(now);
    }
  }
  assert.notDeepEqual(looks[0], looks.at(-1), `${scene}: the clock moves the scene`);
}
console.log(`ok 1 the ${Object.keys(SCENES).length} reward scenes run from their code strings to their end (${runs} styles)`);
