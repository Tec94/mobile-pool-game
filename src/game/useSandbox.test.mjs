// Run: npm test. A Workshop table pays nothing and counts for nothing. Its screen is React Native, so its wiring is read, not run.
import assert from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { modeOf, setupOf } from './mode.ts';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const once = (src, line, why) => assert.strictEqual(src.split(line).length - 1, 1, why);
const WATCHED = /progress|daily|online|career|learn|scenarios|tournament|account|useShelf/;

test('a Workshop table is no match: nobody to beat, no seat that pays', () => {
  const x = setupOf(modeOf({ sandbox: 0, ai: -1, lesson: -1, back: 'Learn' }), { set: { game: 8, race: 1 } });
  assert.deepStrictEqual([x.me, x.vs, x.lose], [-1, false, undefined]);
});

test('no file of the Workshop can reach a pay, a count or the server: from progress it takes the save of a file, and the House Cue its numbers; from online the check that a cue can play a stroke, and the words and the tabs of the Shelf, whose calls are all in useShelf.ts', () => {
  const files = ['./useSandbox.ts', '../ui/SandboxHud.tsx', '../ui/BuilderHud.tsx', '../ui/BenchCards.tsx', '../ui/screens/Workshop.tsx', ...readdirSync(new URL('../workshop/', import.meta.url)).filter(f => /\.tsx?$/.test(f) && !f.includes('.test.')).map(f => `../workshop/${f}`)];
  const from = files.flatMap(f => [...read(f).matchAll(/from '([^']+)'/g)].map(m => m[1])).filter(m => WATCHED.test(m));
  assert.deepStrictEqual([...new Set(from)].sort(), ['../../online/shelf', '../online/replay.ts', '../progress/cues.ts', '../progress/save.ts', '../useShelf']);
  // The Shelf's own files: only useShelf.ts holds the calls, and none can reach a pay or a count.
  const SHELF = { '../ui/useShelf.ts': ['../account/device', '../online/device', '../online/shelf'], '../ui/ShelfPost.tsx': ['../online/protocol', '../online/shelf', './useShelf'], '../ui/TableMenu.tsx': ['../online/shelf', './useShelf'],
    '../ui/screens/Shelf.tsx': ['../../online/shelf', '../useShelf'], '../ui/screens/Linked.tsx': ['../../online/shelf', '../useShelf'], '../ui/CardGrid.tsx': ['../online/shelf'] };
  for (const [f, may] of Object.entries(SHELF)) assert.deepStrictEqual([...read(f).matchAll(/(?:from|import|require\() ?'([^']+)'/g)].map(m => m[1]).filter(m => WATCHED.test(m)).sort(), may, f);
});

test('a shot at rest goes to the Workshop table, and never to the rules, the ledger or the pay; the app gives its screen nothing that pays', () => {
  const hook = read('./useSandbox.ts'), loop = read('./useGameLoop.ts'), screen = read('./GameScreen.tsx'), app = read('../../App.tsx');
  once(screen, 'run: sr?.loop ?? sb?.loop,', "the loop's own step for a run or a Workshop table");
  once(loop, 'else if (!queue.value.length && run) { table.current.rec = null; run.current.step(rec as Rec); }\n        else if (!queue.value.length) {\n          let next = rule(', 'the ruling, and the pay under it, is the other branch');
  once(loop, 'if (rp) play(rp, ms, ev => { if (rp.speed === 1) hear(ev, look.pre, B, k++, hits); });\n          else moving.current = advance(', 'a replay runs its own balls, and is heard at full speed only');
  once(loop, 'if (rp) run!.current.ran!();\n          scheduleOnUI(push, draw.current()', 'the leave is on the last picture of a replay');
  once(loop, 'return rp ? !held.current && rolls(rp) : moving.current', 'the pause card holds a replay');
  once(screen, 'const film = (t: Table) => { setSheet(false); table.current = t; paint(); shot.set({ locked: shut() }); };', 'a replay, and Done after it, keep the aim, the spin and the power');
  once(hook, 'return s === cur.current ? undefined : show(s, p.m);', 'nothing to take back: the table is not touched');
  once(hook, 'if (s === cur.current) return; faces.current = m; return reel(s, cue);', 'nothing to watch: the table is not touched');
  once(hook, 'const k = proofFrame(cur.current, r, SLICE, () => performance.now());', 'the proof is played a part in each frame'); assert(!/\b(runOn|runFor|run)\b/.test(hook.match(/import [^;]*workshop\/level'/)[0]), 'and nowhere else');
  once(app, '<Game key={typeof route.bench === \'object\' ? route.bench.id : `bench${route.bench}`} set={set} change={change} sandbox={route.bench} onBench={bench} onWall={postWall} onQuit={() => goTo(quit(route))} />', 'no onClear, onPass, onMatch, chalk or week: a way to another table, and the paywall, which leads back to the table');
});
