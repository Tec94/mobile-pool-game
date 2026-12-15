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

test('career: six chapters of ten typed stages, gates that rise, a free first chapter and first clears as drops', async () => {
  const { CAREER, CASES } = await import('./economy.ts'), { readFileSync } = await import('node:fs'), { join } = await import('node:path');
  const J = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'scripts', 'economy.json'), 'utf8')), K = J.career;
  assert.ok(CAREER, 'the generator writes the career data');
  assert.deepStrictEqual(CAREER.chapters.map(c => [c.name, c.stages.length]), K.chapters.map(c => [c.name, 10]), 'the chapters in order, ten stages each');
  assert.deepStrictEqual(CAREER.chapters.map(c => c.stages.map(s => [s.type, s.rating, s.minutes])), K.chapters.map(c => c.stages.map(s => [s.type, s.rating, s.minutes])), 'type, rating and minutes as the json has them');
  const gates = CAREER.chapters.map(c => c.gate);
  assert.strictEqual(gates[0], 0, 'chapter 1 has no gate'); assert.ok(gates.every((g, i) => !i || g > gates[i - 1]), `the gates rise: ${gates}`);
  assert.deepStrictEqual(CAREER.chapters.map(c => c.free), [true, false, false, false, false, false], 'only chapter 1 is free');
  assert.ok(CAREER.chapters[0].stages.every(s => s.rating <= CAREER.freeTopRating), 'the free chapter stays under the free tier');
  // Every thing of a json reward (a first clear, a chapter reward) is in its drops, with its count, and nothing more;
  // a piece or a cue carries its cue's rarity.
  const same = (drops, f, at) => {
    const n = (kind, key) => drops.find(d => d.kind === kind && (!key || d.id === key || d.case === key))?.n, cued = drops.filter(d => d.kind === 'piece' || d.kind === 'cue');
    assert.deepStrictEqual([n('coins'), n('diamonds')], [f.coins, f.diamonds], `${at}: coins and diamonds`);
    for (const [id, k] of Object.entries(f.pieces ?? {})) assert.strictEqual(n('piece', id), k, `${at}: ${id} pieces`);
    for (const [id, k] of Object.entries(f.cases ?? {})) assert.strictEqual(n('case', id), k, `${at}: ${id} cases`);
    assert.deepStrictEqual(drops.filter(d => d.kind === 'wild').map(d => [d.rarity, d.n]), f.wild ? [f.wild] : [], `${at}: wild pieces`);
    assert.deepStrictEqual(drops.filter(d => d.kind === 'cue').map(d => [d.id, d.n]), f.cue ? [[f.cue, 1]] : [], `${at}: its cue`);
    assert.deepStrictEqual(cued.map(d => d.rarity), cued.map(d => J.cues[d.id].rarity), `${at}: a piece or a cue has its cue's rarity`);
    assert.strictEqual(drops.length, Object.keys(f).filter(k => k !== 'chapterReward').reduce((a, k) => a + (typeof f[k] === 'object' && !Array.isArray(f[k]) ? Object.keys(f[k]).length : 1), 0), `${at}: nothing more`);
  };
  for (const [c, ch] of CAREER.chapters.entries()) {
    assert.ok(ch.reward.length && ch.reward.every(d => d.n > 0), `chapter ${c + 1}: a reward`);
    same(ch.reward, K.chapters[c].reward, `chapter ${c + 1}'s reward`);
    assert.deepStrictEqual(ch.stages.map(s => !!s.reward), [...Array(9).fill(false), true], `chapter ${c + 1}: the boss carries the chapter reward`);
    for (const [i, s] of ch.stages.entries()) {
      assert.ok(s.first.length && s.first.every(d => d.n > 0 && ['coins', 'diamonds', 'piece', 'wild', 'case', 'cue'].includes(d.kind)), `${c + 1}-${i + 1}: a first clear of known drops`);
      assert.ok(s.first.every(d => (d.kind !== 'piece' && d.kind !== 'cue') || CUE_IDS.includes(d.id)) && s.first.every(d => d.kind !== 'case' || CASES[d.case]), `${c + 1}-${i + 1}: its cues and cases exist`);
      same(s.first, K.chapters[c].stages[i].firstClear, `${c + 1}-${i + 1}`);
      // a match is a race, by its minutes; a solo, arcade or drill try has its own pay
      assert.strictEqual(['match', 'weight', 'boss'].includes(s.type), s.race >= 1, `${c + 1}-${i + 1}: a race only for a match`);
      assert.ok(s.type === 'boss' ? s.race <= 2 : !s.race || s.race === 1, `${c + 1}-${i + 1}: a ${s.type} that is a race to ${s.race}: a match that is no boss is one rack, as the balance sim plays it, and career.pay names no boss past a race to 2`);
      assert.strictEqual(['solo', 'arcade', 'drill'].includes(s.type), !!s.tryPay, `${c + 1}-${i + 1}: a try pay only for a run`);
    }
  }
  assert.deepStrictEqual([CAREER.chapters[0].stages[0].race, CAREER.chapters[1].stages[9].race], [1, 2], 'a 7 minute match is one rack, a 13 minute boss a race to 2 (career.pay)');
  assert.deepStrictEqual(Object.keys(CAREER.meaning).sort(), ['arcade', 'boss', 'drill', 'match', 'solo', 'weight'], 'three star lines per stage type');
  assert.ok(Object.values(CAREER.meaning).every(m => m.length === 3 && m.every(Boolean)));
  assert.deepStrictEqual(CAREER.meaning, K.stars.meaning, 'the star lines as the json words them');
  assert.deepStrictEqual([CAREER.star, CAREER.replayPay, CAREER.sitOut, CAREER.freeTopRating, CAREER.margin], [J.faucets.diamonds.careerStar, K.replayPay, { fails: K.sitOut.fails, boss: K.sitOut.boss }, K.freeTopRating, { balls: 3, nine: 3, racks: 2 }], 'a star\'s diamonds, the replay share, the sit-out rule, the free tier\'s top rating and the margin of star 3');
});

test('faucets: the generator writes what play pays from faucets, the numbers in words read from their words', async () => {
  const { FAUCETS } = await import('./economy.ts'), { MAX_LEVEL } = await import('./profile.ts'), { execFileSync } = await import('node:child_process'), { readFileSync, writeFileSync, mkdtempSync } = await import('node:fs'), { join } = await import('node:path');
  const root = join(import.meta.dirname, '..', '..'), J = JSON.parse(readFileSync(join(root, 'scripts', 'economy.json'), 'utf8')), F = J.faucets, D = F.diamonds;
  assert.ok(FAUCETS, 'the generator writes FAUCETS');
  assert.deepStrictEqual([FAUCETS.levelUp, FAUCETS.levelUp.length, FAUCETS.lap], [D.levelUp.perLevel, MAX_LEVEL - 1, { xp: 2600, diamonds: 10 }], 'a diamond count per level 2 to 50, and the lap past 50');
  assert.deepStrictEqual(FAUCETS.levelCases, [[10, 'tour'], [5, 'hard']], 'every 10th level a Tour Case, else every 5th a Hard Case (as sim.mjs pays them)');
  assert.deepStrictEqual([FAUCETS.firstWin, FAUCETS.weekCard], [{ coins: F.coins.firstWinOfDay, diamonds: D.firstWinOfDay }, { days: 7, cases: { tour: 1 } }], 'the first win of the day; the week card: every 7th win-day, from its rule');
  assert.deepStrictEqual([FAUCETS.dailyFirst, FAUCETS.dailyStreak, FAUCETS.feat], [3, { every: 7, diamonds: 15 }, 15], 'the Daily Table and a feat');
  assert.deepStrictEqual([FAUCETS.medal, FAUCETS.stars, FAUCETS.lesson], [[0, 10, 20, 40], { every: 12, diamonds: 4, cases: { soft: 1 } }, { each: 1, cases: { 1: 'soft', 5: 'soft', 13: 'hard' } }], 'a medal by trophy (1 bronze to 3 gold), scenario stars, lessons');
  assert.deepStrictEqual(FAUCETS.gold, F.pieces.tournamentGoldFirstTime.map(g => ({ cup: g.cup, wild: g.wild })), 'the wild pieces of a first gold, per cup');
  const dir = mkdtempSync(join((await import('node:os')).tmpdir(), 'faucets-')), bad = join(dir, 'e.json');
  writeFileSync(bad, JSON.stringify({ ...J, faucets: { ...F, diamonds: { ...D, weekCard: { ...D.weekCard, rule: 'Every day with a win' } } } }));
  assert.throws(() => execFileSync(process.execPath, [join(root, 'scripts', 'economy.mjs'), bad, join(dir, 'out.ts')], { stdio: 'pipe' }), /weekCard/, 'a reworded rule stops the generator');
  const lapOff = lap => { writeFileSync(bad, JSON.stringify({ ...J, faucets: { ...F, diamonds: { ...D, levelUp: { ...D.levelUp, lapAfter50: { ...D.levelUp.lapAfter50, ...lap } } } } })); return () => execFileSync(process.execPath, [join(root, 'scripts', 'economy.mjs'), bad, join(dir, 'out.ts')], { stdio: 'pipe' }); };
  for (const lap of [{ xp: 3000 }, { diamonds: 12 }]) assert.throws(lapOff(lap), /lapAfter50/, `the lap's ${Object.keys(lap)[0]} and its rule's words part: the generator stops`);
});
