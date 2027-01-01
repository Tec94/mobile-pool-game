// Run: npm test   (the AI runs on a worklet runtime: src/ai/think.ts). Compiles the files with a 'worklet' directive
// through babel-preset-expo, as Metro does, and checks what the worklets plugin made of them: every function think()
// reaches is a worklet, and none captures undefined. A worklet sees only what is defined before it in its file, so a
// call to a function defined further down breaks it, on the JS thread too. Then it plays a rack with the compiled code.
import assert from 'node:assert';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
const require = createRequire(import.meta.url), root = path.resolve(import.meta.dirname, '../..');
const babel = require('@babel/core'), preset = require.resolve('babel-preset-expo', { paths: [require.resolve('expo')] });
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

globalThis.__DEV__ = false;
const done = {}, FILES = ['physics/engine', 'rules/rules', 'ai/shot-ai', 'ai/styles', 'ai/aim', 'ai/turn', 'progress/pay', 'progress/cues', 'progress/economy', 'shot/aim'];
function load(name) { // a compiled file as a CommonJS module; the other files of FILES come compiled too
  if (done[name]) return done[name].exports;
  const file = path.join(root, 'src', name + '.ts'), m = done[name] = { exports: {} };
  const { code } = babel.transformFileSync(file, { presets: [preset], babelrc: false, configFile: false, envName: 'production', caller: { name: 'metro', platform: 'ios', bundler: 'metro' } });
  const req = id => { const k = path.relative(path.join(root, 'src'), path.resolve(path.dirname(file), id)).replace(/\.ts$/, ''); return FILES.includes(k) ? load(k) : require(id); };
  new Function('require', 'module', 'exports', code)(req, m, m.exports);
  return m.exports;
}
const turn = load('ai/turn');
const seen = new Set(), bad = [];
const walk = (f, at) => {
  if (seen.has(f)) return; seen.add(f);
  if (!f.__workletHash) return bad.push(`${at}: not a worklet`);
  (f.__closure ?? []).forEach((v, i) => {
    const p = `${at} > ${f.name}[${i}]`;
    if (v === undefined) bad.push(`${p}: undefined (defined below its caller?)`);
    else if (typeof v === 'function') walk(v, p);
    else if (v && typeof v === 'object') JSON.stringify(v, (k, x) => (typeof x === 'function' && walk(x, `${p}.${k}`), x));
  });
};
walk(turn.think, 'think');
walk(load('shot/aim').aimGuide, 'aimGuide'); // the aim guide runs there too (src/shot/far.ts)
for (const k of FILES.slice(0, 4)) for (const [name, f] of Object.entries(load(k))) if (typeof f === 'function') walk(f, `${k}.${name}`);
assert.deepStrictEqual(bad, [], 'every function think() reaches is a worklet with all it captures defined');
assert(seen.size > 50, `${seen.size} worklets`);
ok(`the worklets plugin compiles think() and ${seen.size - 1} more worklets, none of them broken`);

// On a phone the worklet runtime gets each worklet as its code string and makes it a function in an empty global scope, so
// a captured name exists only inside the body. A default parameter that uses one (cue = CUE) throws there and only there:
// think() then failed at once and ran on the JS thread instead, freezing the screen.
const heads = [...seen].flatMap(f => { const { code } = f.__initData, names = code.match(/const\s*\[([^\]]*)\]\s*=\s*this\.__closure/)?.[1].split(',') ?? [], head = code.slice(0, code.search(/\)\s*\{/));
  return names.filter(k => new RegExp(`=[^,]*(?<![\\w$.])${k.trim().replace(/\$/g, '\\$')}(?![\\w$])`).test(head)).map(k => `${f.name}: ${k}`); });
assert.deepStrictEqual(heads, [], 'no default parameter uses a captured name');
// Each function is made once, but a captured object or array is copied for every function that captures it (react-native-worklets
// SerializableObject::toJSValue), so === on one is false there though true on the JS thread.
const bare = vm.createContext({ performance }), made = new Map();
const conv = v => typeof v === 'function' && v.__workletHash ? asPhone(v) : Array.isArray(v) ? v.map(conv) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
const asPhone = f => made.get(f) ?? (o => { const g = vm.runInContext(f.__initData.code, bare).bind(o); made.set(f, o._recur = g); o.__closure = (f.__closure ?? []).map(conv); return g; })({});

// A rack on the compiled code, which is also what the JS thread runs: think() for both seats, to the end, at a rating
// between tiers (the Rival's aiParams) and at the Chinese Masters' (its tricks; its first shots only). Rookie's rack is
// thought out from the code strings alone too, as on a phone: each move is the same.
const E = load('physics/engine'), Ru = load('rules/rules');
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), [bx, by] = E.breakSpot();
const phone = asPhone(turn.think);
for (const rating of [1, 2.5, 7]) {
  const t0 = performance.now(), cap = rating < 7 ? 150 : 4; // a few shots prove the Masters' compiled search: a whole rack of it takes ~10 s
  let s = Ru.newGame(8, 0, true), B = [mk(bx - 1e-3, by), ...E.rack(8).map(([, x, y]) => mk(x, y))], shots = 0;
  const ids = [0, ...E.rack(8).map(([id]) => id)];
  while (s.phase !== 'over' && shots < cap && !(s.phase === 'break' && shots)) { // a rack started over ends the check too
    if (s.choice) { s = Ru.choose(s, turn.choiceFor(s)); continue; }
    shots++;
    const go = f => f(B.map(b => ({ ...b })), ids, s, rating, shots, 0, undefined, Infinity), m = go(turn.think);
    if (rating === 1) assert.strictEqual(JSON.stringify(go(phone)), JSON.stringify(m), `shot ${shots}: a phone plays another move than the JS thread`);
    if (m.at) Ru.moveCue(B, m.at[0], m.at[1], s.hand); if (m.call >= 0) s = Ru.setCall(s, m.call);
    const r = Ru.newRec(), ev = []; E.strike(B[0], m.shot);
    for (let k = 0; k < 60000 && (ev.length = 0, E.step(B, ev)); k++) Ru.record(r, ev, B, ids);
    s = Ru.judge(s, r); for (const id of s.spot) Ru.spotBall(B, ids.indexOf(id)); if (s.hand) Ru.handCue(B, s.hand);
  }
  assert(rating < 7 ? s.phase !== 'play' && shots < cap : shots === cap || s.phase === 'over', `the rack ends at rating ${rating} (${shots} shots, ${s.note})`);
  ok(`compiled code plays an 8-ball rack at rating ${rating}: ${shots} shots, ${s.note || s.phase}, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

{ // the same first shots, thought out by the code strings alone, are the shots the module's functions choose
  const [x, y] = [E.P.L / 4, E.P.W / 3], B = [mk(x, y), mk(1.5, 0.4), mk(1.1, 0.8), mk(0.6, 0.3), mk(1.9, 0.9)], ids = [0, 1, 2, 9, 8], s = { ...Ru.newGame(8, 0, true), phase: 'play', hand: false };
  for (const rating of [0, 2.5, 5]) { const run = f => f(B.map(b => ({ ...b })), ids, s, rating, 3, 0, undefined, Infinity).shot;
    assert.deepStrictEqual({ ...run(asPhone(turn.think)) }, { ...run(turn.think) }, `rating ${rating}`); }
  ok('think() runs from its code strings alone, as on a phone, and picks the same shots');
}
{ // the guide on a Workshop table, from its code strings alone as on a phone: walls and posts go across as plain data
  const [x, y] = [0.4, 0.55], B = [mk(x, y), mk(1.2, 0.55)], l = 0.5, pc = { walls: [[0.8, 0.3, 0.8, 0.8, -1, 0, 1 / (l * l), 0], [0.8, 0.8, 0.8, 0.3, 1, 0, 1 / (l * l), 0]], posts: [[0.7, 0.2, 0.022, 0]] };
  const far = asPhone(load('shot/aim').aimGuide), go = (ang, ...pc) => far(B.map(b => ({ ...b })), { ang, speed: 2, a: 0, b: 0 }, 10, 8000, { ...E.CUE }, false, 1, '', ...pc), end = g => g.path.at(-1)[0];
  assert.deepStrictEqual(JSON.stringify(go(0.01, pc)), JSON.stringify(load('shot/aim').aimGuide(B, { ang: 0.01, speed: 2, a: 0, b: 0 }, 10, 8000, E.CUE, false, 1, '', pc)));
  assert(go(0.01).first === 1 && go(0.01, pc).first === -1 && go(0.01, pc).path.every(q => q[0] < 0.8), 'the line stays on its side of the wall');
  assert(go(Math.atan2(-0.35, 0.3), pc).path.some((q, i, a) => i && i < a.length - 1 && Math.hypot(q[0] - 0.7, q[1] - 0.2) < 0.053), 'and comes off the post');
  const q = asPhone(E.quiet), st = asPhone(E.step), C = [mk(0.75, 0.55)]; C[0].vx = 2; assert(q(C, pc) < q(C), 'quiet() sees the wall'); for (let i = 0; i < 60; i++) st(C, [], pc); assert(C[0].x < 0.8 && C[0].vx < 0, 'step() too');
  ok('the guide, step() and quiet() take walls and posts from their code strings alone');
}
