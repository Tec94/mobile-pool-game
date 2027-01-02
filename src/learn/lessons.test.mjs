// Run: npm test. Every lesson's reference shot passes on the engine (watch must never fail), and the verdict says
// what went wrong.
import assert from 'node:assert';
import { CUE, P, step, strike } from '../physics/engine.ts';
import { shotTip } from '../render/tip.ts';
import { cushions } from '../render/table.ts';
import { freeHalf, guidedLine, LESSONS, lessonTable, litCushions, newLessonRec, noteLesson, readDone, setsSpin, short, soloTable, verdict } from './lessons.ts';
import { VARIANTS } from './variants.ts';
import { SCENARIOS } from '../scenarios/data.ts';
import { nose } from '../rules/rules.ts';
import { nudge } from '../shot/aim.ts';

const play = (l, ang, power, tip, land) => {
  const { B, ids } = lessonTable(l), r = newLessonRec(), ev = [], sh = { ang, speed: power * CUE.maxSpeed, ...shotTip(tip) };
  strike(B[0], sh);
  for (let i = 0; i < 40000; i++) { ev.length = 0; const mv = step(B, ev); noteLesson(r, ev, B, ids); if (!mv) break; }
  return verdict(l, r, B[0], sh, land);
};
const at = id => LESSONS.find(l => l.id === id);

assert.strictEqual(LESSONS.length, 13, 'thirteen lessons');
assert.deepStrictEqual(['aim', 'power', 'follow', 'bank', 'masse'].map(id => short(at(id))), ['Aim', 'Power control', 'Follow', 'Banks', 'Massé'], 'the names on the tiles and on the key to the next lesson');
assert.strictEqual(new Set(LESSONS.map(l => l.id)).size, 13, 'lesson ids are unique: the save keeps them');
for (const l of LESSONS) {
  assert(l.watch && Math.max(l.watch.length, guidedLine(l).length) <= 35, `${l.id}: watch says what to look at, and the guided step what to do, on one line of a 320 pt phone`);
  const v = play(l, l.ref.ang, l.ref.power, l.ref.tip);
  assert(v.ok, `${l.id}: the reference shot fails: ${v.say}`);
  // a lesson can be passed by a person: a tenth of a degree, or 3% of power, either side of the reference still passes
  for (const d of [-0.002, 0.002]) assert(play(l, l.ref.ang + d, l.ref.power, l.ref.tip).ok, `${l.id}: too tight at ${d} rad`);
  for (const d of [-0.03, 0.03]) assert(play(l, l.ref.ang, l.ref.power + d, l.ref.tip).ok, `${l.id}: too tight at power ${d}`);
}
{ const l = at('draw'), { ang, power, tip } = l.ref;
  assert.match(play(l, ang, power, { ...tip, y: 0.6 }).say, /went the wrong way/, 'draw: follow in place of draw goes the wrong way');
  assert.match(play(l, ang, power, { ...tip, y: -0.1 }).say, /wrong way|short of the ring/, 'draw: too little draw misses the ring');
  assert.match(play(l, ang + 0.3, power, tip).say, /missed the pocket|hit nothing/, 'draw: a bad aim misses');
}
assert.match(play(at('kick'), 0, 0.45, { x: 0, y: 0, elev: 0 }).say, /cushion first/, 'kick: straight at the 2 is no kick');
assert.match(play(at('jump'), 0, 0.5, { x: 0, y: 0, elev: 0 }).say, /hit the 2 first/, 'jump: a level shot hits the blocker');
assert.match(play(at('safety'), at('safety').ref.ang, 0.02, { x: 0, y: 0, elev: 0 }).say, /hit nothing|cushion after/, 'safety: too soft is a foul');
{ // Nothing hit: more power only for a cue ball that was too soft to get there, never for a jump or a kick struck too hard.
  const say = (id, d, power) => { const l = at(id); return play(l, l.ref.ang + d, power, l.ref.tip).say; }, no = 'The cue ball hit nothing. ', aim = `${no}Follow the aim guide to the ghost ball.`;
  assert.deepStrictEqual([say('aim', 0, 0.05), say('aim', 0.3, 0.4), say('kick', 0, 0.1), say('kick', -0.15, 1), say('jump', 0.3, 1), say('kick', 0.08, 0.35), say('kick', 0.08, 0.1)], [`${no}Use more power.`, aim, `${no}Use more power.`, aim, aim, aim, `${no}Use more power, and follow the aim guide to the ghost ball.`], 'off its line, more power alone would miss too');
  const t = [at('kick'), ...VARIANTS.kick.map(v => ({ ...at('kick'), ...v }))].map(l => play(l, l.ref.ang, 1, l.ref.tip).say).filter(s => s.startsWith(no));
  assert(t.length && t.every(s => s === `${no}Hit softer.`), `a kick on its line, too hard: ${t}`);
}
{ // A bank lights two cushions next to each other round the table (six: the end rails, and each long rail either side
  // of its side pocket, numbered from the head half of the y = 0 rail), one of them the cushion the reference banks off.
  const l = at('bank'), lit = litCushions(l);
  assert(lit && lit.length === 2 && lit.includes(4), `bank: the cushion the reference banks off is lit (${lit})`);
  assert([1, 5].includes((lit[1] - lit[0] + 6) % 6), 'bank: with one of its neighbours');
  assert.deepStrictEqual(litCushions({ ...l }), lit, 'bank: the same pair every time');
  assert.strictEqual(litCushions(at('aim')), null, 'a table that wants no bank lights nothing');
  // The table draws cushion k (the lit glow fills it) round nose k.
  for (let k = 0; k < 6; k++) { const n = nose(k), on = (x, y) => cushions()[k].some(q => Math.hypot(q[0] - x, q[1] - y) < 1e-12); assert(on(n[0], n[1]) && on(n[2], n[3]), `cushion ${k} has nose ${k}`); }
  // Worked out for each table, not each id: the scenario generator judges many bank tables before they have one.
  const W = P.W, flip = { ...l, id: '', type: 'bank', cue: [l.cue[0], W - l.cue[1]], balls: l.balls.map(([n, x, y]) => [n, x, W - y]), ref: { ...l.ref, ang: -l.ref.ang } };
  const mine = litCushions({ ...l, id: '', type: 'bank' }), flipped = litCushions(flip);
  assert(mine.includes(lit[0]) && flipped.includes(4 - lit[0]), `two tables with no id: each its own cushion (${mine}; ${flipped})`);
  // The 1 banks off the middle of cushion k and drops in the far side pocket (4, on the y = 0 rail): it passes only off a lit cushion.
  const Rc = 0.0275, mids = [[P.L / 4, Rc], [3 * P.L / 4, Rc], [P.L - Rc, P.W / 2], [3 * P.L / 4, P.W - Rc], [P.L / 4, P.W - Rc], [Rc, P.W / 2]];
  const off = (k, at = mids[k]) => {
    const { B, ids } = lessonTable(l), r = newLessonRec();
    noteLesson(r, [{ t: 'bb', a: 0, b: 1, x: 0.75, y: P.W - 0.36 }, ...(at ? [{ t: 'rail', a: 1, x: at[0], y: at[1] }] : []), { t: 'pocket', a: 1, x: P.L / 2, y: -0.04 }], B, ids);
    return verdict(l, r, B[0]);
  };
  for (let k = 0; k < 6; k++) { const v = off(k); assert.strictEqual(v.ok, lit.includes(k), `bank: off cushion ${k} (lit ${lit}): ${v.say}`); if (!v.ok) assert.strictEqual(v.say, 'Bank it off a lit cushion.'); }
  assert.strictEqual(off(-1).say, 'Bank it off a lit cushion.', 'bank: potted with no bank');
  assert.strictEqual(off(-1, [P.L / 2 - 0.04, P.W - 0.01]).say, 'Bank it off a lit cushion.', 'bank: a pocket jaw next to a lit cushion is no bank');
  assert.strictEqual(play(l, 2.5781, 0.6, l.ref.tip).say, 'Bank it off a lit cushion.', 'bank: on the engine, a shot that drops the 1 with no bank');
}
{ // Solo deals a new table each shot (scripts/make-lesson-variants.mjs): every variant passes as its lesson must.
  for (const l of LESSONS) {
    assert(VARIANTS[l.id]?.length >= 4, `${l.id}: solo has tables to vary`);
    for (const v of VARIANTS[l.id]) {
      const t = { ...l, ...v }, ok = (d = 0, p = 0) => play(t, v.ref.ang + d, v.ref.power + p, v.ref.tip).ok;
      assert(ok() && ok(-0.002) && ok(0.002) && ok(0, -0.03) && ok(0, 0.03), `${l.id}: variant ${JSON.stringify(v.cue)} too tight or failing`);
    }
    let t = soloTable(l);
    for (let i = 0; i < 20; i++) { const u = soloTable(l, t); assert.notStrictEqual(u, t, `${l.id}: two solo shots in a row on one table`); t = u; }
  }
}
{ // A miss never sends the player the wrong way: on each ring table, over the power and the spin, a card asks for more
  // power only when the shot had less than the reference, and for less only when it had more. The spin the same.
  const wrong = []; let told = 0;
  for (const l of LESSONS.filter(l => l.goal.zone)) for (const t of [l, ...VARIANTS[l.id].map(v => ({ ...l, ...v }))]) for (const off of [0, 0.3, -0.3]) for (let p = 0.1; p < 1.01; p += 0.1) {
    const y = Math.max(-1, Math.min(1, t.ref.tip.y + off)), { ok, say } = play(t, t.ref.ang, p, { ...t.ref.tip, y }), d = p - t.ref.power, dy = y - t.ref.tip.y;
    if (ok) continue;
    if (/stopped short|harder|firmer|more power|ran past|softer|less power|higher|lower/i.test(say)) told++;
    if ((d > 0.001 && /stopped short|harder|firmer|more power/i.test(say)) || (d < -0.001 && /ran past|softer|less power/i.test(say)) || (dy > -0.1 && /higher/.test(say)) || (dy < 0.1 && /lower/.test(say))) wrong.push(`${l.id} ${p.toFixed(1)} ${off}: ${say}`);
  }
  assert(told > 300, `the sweep has misses that say what to change (${told})`);
  assert.deepStrictEqual(wrong, [], `${wrong.length} of ${told} misses point the wrong way`);
}
{ // A pocket miss at about the right power says the side and the size, in the words of the fine-aim bar: a turn that
  // way brings the aim nearer to the reference (the bar's right, or down in landscape, is a smaller angle: aim.ts nudge).
  let n = 0;
  for (const l of LESSONS.filter(l => l.goal.pot)) for (const t of [l, ...VARIANTS[l.id].map(v => ({ ...l, ...v }))]) for (const d of [-0.03, -0.012, 0.012, 0.03]) {
    const say = (p = 0, land = false, turn = 0) => play(t, t.ref.ang + d + turn, t.ref.power + p, t.ref.tip, land).say, s = say();
    if (!/wide/.test(s)) { assert.doesNotMatch(s, /missed the pocket/, `${l.id} ${d}: ${s}`); continue; } // it hit another ball first, or went in
    n++;
    assert.match(s, Math.abs(d) < 0.02 ? /^The \d went just wide\. Slide the fine-aim bar a touch (left|right)\.$/ : /^The \d went well wide\. Slide the fine-aim bar (left|right)\.$/, `${l.id} ${d}`);
    const side = s.endsWith('right.') ? 1 : -1;
    assert(Math.abs(nudge(d, side)) < Math.abs(d), `${l.id} ${d}: ${s}`);
    assert(say(0, true).endsWith(side > 0 ? 'down.' : 'up.'), `${l.id} ${d}: landscape, where the bar stands up`);
    assert(say(0, false, 2 * Math.PI) === s, 'an aim turned all the way round says the same');
    assert.doesNotMatch(say(0.3), /wide/, `${l.id} ${d}: the power far off says nothing of the side`);
  }
  assert(n > 60, `pocket misses to check (${n})`);
}
{ // A scratch at the reference power and spin is down to the aim: the card turns the bar toward the reference, and says nothing of the spin or the power.
  let n = 0;
  for (const t of [...LESSONS.flatMap(l => [l, ...VARIANTS[l.id].map(v => ({ ...l, ...v }))]), ...SCENARIOS]) for (let d = -0.03; d < 0.031; d += 0.004) {
    const { say } = play(t, t.ref.ang + d, t.ref.power, t.ref.tip);
    if (!/cue ball went in/.test(say)) continue;
    n++; assert.match(say, d > 0 ? /^The cue ball went in\. Slide the fine-aim bar (a touch )?right\.$/ : /^The cue ball went in\. Slide the fine-aim bar (a touch )?left\.$/, `${t.id} ${d.toFixed(3)}`);
  }
  assert(n > 40, `scratches to check (${n})`);
}
{ // A pocket miss on the reference aim is down to the spin or the power: the card names that control, not the aim.
  const spin = { x: 0, y: 0, p: 0 };
  for (const t of LESSONS.filter(l => l.goal.pot).flatMap(l => [l, ...VARIANTS[l.id].map(v => ({ ...l, ...v }))])) for (const [k, d] of [['x', 0.3], ['x', -0.3], ['y', 0.4], ['y', -0.4], ['p', 0.3], ['p', -0.2]]) {
    const { ang, power, tip } = t.ref, to = { ...tip, [k]: (tip[k] ?? 0) + d }, { say } = play(t, ang, k === 'p' ? power + d : power, k === 'p' ? tip : to);
    if (Math.hypot(to.x, to.y) > 1 || !/^The \d .*(missed the pocket|wide)/.test(say)) continue;
    spin[k]++; assert.match(say, { x: d > 0 ? /Hit further left\.$/ : /Hit further right\.$/, y: d > 0 ? /Hit lower\.$/ : /Hit higher\.$/, p: d > 0 ? /Hit softer\.$/ : /Hit harder\.$/ }[k], `${t.id} ${k} ${d}`);
  }
  assert(spin.x > 20 && spin.p > 3, `misses to check (${JSON.stringify(spin)})`);
}
{ // The card of a miss goes to the half of the table with no ball at rest (0 = the half at x = 0); a potted ball does not count.
  const b = (x, on = true) => ({ x, on }), L = P.L;
  assert.deepStrictEqual([[b(0.1 * L), b(0.4 * L)], [b(0.6 * L), b(0.9 * L)], [b(0.1 * L), b(0.9 * L)], [b(0.1 * L), b(0.9 * L, false)], [b(0.5 * L)], [b(0.9 * L, false)]].map(freeHalf), [1, 0, null, 1, null, null]);
}
// A spin lesson struck at centre ball: the card says so before anything else, and where to hit.
for (const [id, where] of [['follow', 'high'], ['draw', 'low'], ['stun', 'low'], ['side', 'on the right'], ['position', 'low']]) {
  const l = at(id), flat = { x: 0, y: 0, elev: 0 }, says = [0, 0.02, 0.15, -0.15].flatMap(d => [0.3, 0.6, 0.9].map(p => play(l, l.ref.ang + d, p, flat))).filter(v => !v.ok && !/hit nothing|hit the 2|wrong pocket/.test(v.say));
  assert(says.length, `${id}: a centre-ball miss to check`);
  for (const { say } of says) assert(say.startsWith('No spin on that one. The ') && say.endsWith(`. Open the spin ball and hit ${where}.`), `${id}: ${say}`);
}
assert.doesNotMatch(play(at('power'), at('power').ref.ang, 0.9, { x: 0, y: 0, elev: 0 }).say, /spin/, 'power: no spin to ask for');
for (const id of ['follow', 'side']) { // Follow and Side spin need their spin: a centre-ball hit passes none of their tables, at any power.
  const l = at(id), easy = [];
  for (const t of [l, ...VARIANTS[id].map(v => ({ ...l, ...v }))]) for (let p = 0.1; p < 1.01; p += 0.05) for (let d = -0.006; d < 0.007; d += 0.002) if (play(t, t.ref.ang + d, p, { x: 0, y: 0, elev: 0 }).ok) easy.push(`${t.cue} at ${p.toFixed(2)}`);
  assert.deepStrictEqual(easy, [], `${id}: passed with no spin`);
}
{ // Guided: a spin lesson has the player set the dot, and the line says where. The dot and the power the line names pass
  // with room for a thumb: the dot within 0.1 of the limit either way, on the reference aim.
  assert.deepStrictEqual(['aim', 'power', 'follow', 'draw', 'stun', 'side', 'jump', 'masse'].map(id => guidedLine(at(id))), ['Aim the 1 at its pocket. Power 40%.', 'No spin. Power 30%.', 'Spin: halfway up. Power 45%.', 'Spin: well down. Power 60%.',
    'Spin: halfway down. Power 50%.', 'Spin: halfway right. Power 50%.', 'Cue at 40°. Power 90%.', 'Cue at 65°, spin right. Power 50%.']);
  for (const l of LESSONS.filter(setsSpin)) for (const d of [-0.1, 0.1]) { const { ang, power, tip } = l.ref, a = tip.y ? 'y' : 'x'; assert(play(l, ang, power, { ...tip, [a]: tip[a] + d }).ok, `${l.id}: the dot ${d} off misses`); }
}
console.log('lessons: all checks passed');
{
  assert.deepStrictEqual(readDone(null), [], 'no save');
  assert.deepStrictEqual(readDone('{oops'), [], 'damaged save');
  assert.deepStrictEqual(readDone('{"a":1}'), [], 'not a list');
  assert.deepStrictEqual(readDone('["draw","nope",3,"aim","draw"]'), ['aim', 'draw'], 'known ids only, once, in lesson order');
  console.log('lesson save: all checks passed');
}
