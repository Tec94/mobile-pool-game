// Run: npm test   (the generated economy data, scripts/economy.mjs, against the roster in cues.ts)
import assert from 'node:assert';
import test from 'node:test';
import { CUE_IDS, CUES, levelText, STATS } from './cues.ts';
import { CUE_LEVELS, LEVELS, V } from './economy.ts';

test('every cue of the roster has its levels, from its own stats, inside 10, never on a locked stat', () => {
  assert.deepStrictEqual(Object.keys(CUE_LEVELS).sort(), [...CUE_IDS].sort(), 'the same cues');
  for (const id of CUE_IDS) {
    const c = CUES[id], e = CUE_LEVELS[id];
    assert.deepStrictEqual(e.base, { power: c.power, spin: c.spin, aim: c.aim }, `${id}: base stats`);
    assert.strictEqual(e.levels.length, LEVELS.max - 1, `${id}: levels 2 to ${LEVELS.max}`);
    assert.ok(e.levels.every(Boolean), `${id}: no level missing`);
    for (const s of STATS) {
      const add = e.levels.filter(l => l.type === 'stat' && l.stat === s).reduce((a, l) => a + l.value, 0);
      assert.ok(c[s] + add <= 10, `${id}: ${s} past 10`);
      assert.ok(!add || !c.lock?.includes(s), `${id}: ${s} is locked`);
    }
  }
});

test('economy.ts is what scripts/economy.mjs writes from the committed scripts/economy.json, so the two cannot drift', async () => {
  const { execFileSync } = await import('node:child_process'), { mkdtempSync, readFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path');
  const out = join(mkdtempSync(join(tmpdir(), 'economy-')), 'economy.ts'), root = join(import.meta.dirname, '..', '..');
  execFileSync(process.execPath, [join(root, 'scripts', 'economy.mjs'), join(root, 'scripts', 'economy.json'), out]);
  assert.strictEqual(readFileSync(out, 'utf8'), readFileSync(join(import.meta.dirname, 'economy.ts'), 'utf8'), 'run npm run economy and commit both');
  assert.strictEqual(V, JSON.parse(readFileSync(join(root, 'scripts', 'economy.json'), 'utf8')).v, 'the version written is the json\'s');
});

test('the rank rule\'s numbers come from pay.rank, and the form rule it replaced is gone', async () => {
  const { RANK } = await import('./economy.ts'), { readFileSync } = await import('node:fs'), E = JSON.parse(readFileSync(new URL('../../scripts/economy.json', import.meta.url), 'utf8'));
  assert.deepStrictEqual(RANK, { start: 1, min: 1, max: 6, net: 3, under: 1, cut: 0.7 }, 'pay.rank v4');
  assert.ok(!('form' in E.pay) && !JSON.stringify(E).includes('stash.form'), 'no pay.form or stash.form');
});

test('cases: every odds row and bonus table sums to 100, one row per band, a stack per rarity', async () => {
  const { CASES } = await import('./economy.ts');
  const sum = a => a.reduce((x, y) => x + y, 0), near = (a, msg) => assert.ok(Math.abs(a - 100) < 1e-9, `${msg}: ${a}`);
  for (const id of ['soft', 'hard', 'tour']) for (const [i, s] of CASES[id].slots.entries()) {
    if (s.kind === 'pieces') { assert.strictEqual(s.odds.length, CASES.bands.length, `${id} slot ${i}: a row per band`); s.odds.forEach((r, b) => near(sum(r), `${id} slot ${i} band ${b + 1}`)); assert.strictEqual(s.stack.length, 4, `${id} slot ${i}: a stack per rarity`); }
    if (s.kind === 'bonus') near(sum(s.table.map(t => t.p)), `${id} slot ${i} bonus`);
  }
  assert.ok(CASES.tour.slots.some(s => s.sure), 'the Tour Case has its sure slot');
});

test('a trick step carries its line, filled from the cue\'s name and trick (levels.textRule); the Hammer dial is dropped', () => {
  const steps = CUE_IDS.flatMap(id => CUE_LEVELS[id].levels.filter(l => l.type === 'trick').map(l => [id, l]));
  for (const [id, l] of steps) {
    const line = levelText(id, l.text);
    assert.ok(/\{trick\}|\{name\}/.test(l.text) && !line.includes('{') && line.includes(CUES[id].trick) && line.length < 60, `${id}: "${line}"`);
  }
  assert.strictEqual(levelText('house', 'with the {name}'), 'with the House Cue');
  assert.ok(!CUE_LEVELS.ironwood.levels.some(l => l.type === 'trick'), 'no Ironwood (Hammer) dial');
});
