// Run: npm test. Every cue trick over whole racks of random shots (bounded: seeds, not a proof): what it may change in a
// ruling, how often it may act, and that a match with no cue trick is the plain one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forAll } from '../forall.mjs';
import { choose, judge, legalFirst, newGame, newRec, setCall } from '../rules/rules.ts';
import { CUES, dial } from './cues.ts';
import { afterSoft, mog, mogLead, newOmen, notch, omenLine, overdrive, pastLine, ratchet, spendBrake, spendPast, STEPS, trickFor } from './tricks.ts';

const ids = Object.keys(CUES);
function shot(d, s) { // a random record of a shot on the balls that are left
  const pots = d.bool(0.45) ? d.some(s.balls, 0.2).slice(0, 3).map(id => ({ id, pocket: d.int(0, 5) })) : [];
  const first = d.bool(0.08) ? -1 : d.bool(0.6) && s.game === 9 ? Math.min(...s.balls) : d.of(s.balls);
  return { ...newRec(), first, railAfter: first >= 0 && d.bool(0.6), crossed: d.bool(0.9), pots: d.bool(0.08) ? [...pots, { id: 0, pocket: 1 }] : pots, rails: d.some(s.balls, 0.5), good: pots.map(p => p.id) };
}
test('a trick changes only its own ruling, acts only as often as its dial says, and never on the opponent\'s shot', () => forAll(3000 * +(process.env.WIDE ?? 1), d => {
  const own = d.bool(0.1) ? undefined : d.of(ids), lv = d.int(1, 10), t = trickFor(own, 'aim', false, lv), k = t.k, at = `${own} lv ${lv}`;
  const uses = dial('whisper', 'newSoft().left', lv), soft = dial('whisper', 'SOFT', lv), most = dial('ram', 'OVER', lv);
  let s = newGame(d.of([8, 9]), d.int(0, 1), d.bool(), false, d.int(1, 1e6)), used = 0, last = -9, turn = 0, owed = false, sunk = [0, 0], was = s;
  for (let i = 0; i < 40 && s.phase !== 'over'; i++) {
    if (s.choice) { s = choose(s, d.int(0, s.choice.length - 1)); continue; }
    if (d.bool(0.7)) s = setCall(s, d.int(0, 5));
    if (s.turn === 0 && (was.turn !== 0 || !turn)) { t.turn('aim'); turn++; }
    const tap = own === 'whisper' && d.bool(), r = tap ? { ...newRec(), first: s.balls.find(b => legalFirst(s, b)) ?? -1, crossed: true } : shot(d, s), push = s.push && d.bool(0.2), pull = tap ? soft : d.of([d.real(0, 0.2), d.next(), 1]), // tap = a soft shot up to a ball, as Soft hands is for
      elev = d.of([0, 0, 10]), power = t.power(pull, s, elev), plain = judge(s, r, push);
    assert(power <= (own === 'ram' && s.turn === 0 && s.phase !== 'break' && elev < 4 ? most : 1) + 1e-12 && power >= pull - 1e-12, `${at}: power ${power} of a pull of ${pull}`);
    if (own !== 'ram') assert.equal(power, pull, at);
    const dark = t.dark(pull, s, elev);
    if (s.turn === 1) assert(!dark, `${at}: the guide off on the opponent's shot`); else if (own === 'ram') assert.equal(dark, owed && s.phase !== 'break' || power > 1, `${at}: the shot owed`); else assert.equal(dark, own === 'nonchalant', at);
    if (s.turn === 0) { t.strike(pull, s, 'aim', power); if (own === 'ram' && s.phase !== 'break') owed = power > 1; assert.equal(k.owed, owed, `${at}: the shot owed`); }
    const softened = k.softened, before = structuredClone(s), rec = structuredClone(r), n = t.rule(s, r, push); assert.deepEqual([s, r], [before, rec], `${at}: a ruling changes what it reads`);
    if (own === 'whisper' && s.turn === 0 && k.softened) { // Soft hands acted: a foul for no cushion only, on a soft pull, not two turns running
      used++; assert(plain.foul && !n.foul && !r.railAfter && r.first >= 0 && pull <= soft + 1e-9 && s.phase !== 'break' && !push, `${at}: saved a shot it may not`);
      assert(turn - last > 1 && used <= uses, `${at}: turns ${last} and ${turn}, ${used} uses`); last = turn; assert.deepEqual(n, judge(s, { ...r, railAfter: true }), at);
    } else if (own === 'whisper' && s.turn === 1 && softened) { // the shot after it: the opponent's count of fouls in a row stays (9-ball)
      if (s.game === 9 && n.foul && n.phase !== 'over') assert.equal(n.fouls[1], s.fouls[1], `${at}: the opponent's fouls`); assert.equal(n.foul, plain.foul); assert(!k.softened);
    } else if (own === 'nonchalant' && s.turn === 0) {
      assert.equal(n.callAll, s.callAll, `${at}: the opponent's setting`); assert.equal(n.foul, plain.foul, `${at}: a foul forgiven`); if (plain.turn === 0 && plain.phase !== 'over') assert.equal(n.turn, 0, `${at}: a called pot lost its turn`);
    } else assert.deepEqual(n, plain, `${at}: a ruling changed`);
    assert.equal(k.soft.left, uses - (own === 'whisper' ? used : 0), at);
    if (own === 'marble') { if (s.game === 8 || !n.foul) sunk[s.turn] += r.pots.filter(p => p.id).length; assert.deepEqual(k.sunk, sunk, at); const lead = mogLead(n, k.sunk); assert(Number.isInteger(lead)); assert.equal(lead, 0 - mogLead({ ...n, solids: n.solids < 0 ? -1 : 1 - n.solids }, [...k.sunk].reverse()), `${at}: the lead is not the other's lag`); }
    assert.doesNotThrow(() => t.line(n, {}, d.bool()), at); was = s; s = n;
    if (d.bool(0.05) || s.phase === 'over') { t.rack('aim'); used = 0; last = -9; turn = 0; sunk = [0, 0]; was = { turn: 1 }; if (s.phase !== 'over') s = newGame(s.game, d.int(0, 1), s.callAll, false, d.int(1, 1e6)); assert.equal(k.owed, owed, `${at}: a price owed forgotten with the rack`); }
  }
}));
test('the rail: each stop is its own, a longer pull never stops shorter, and the full pull is the full power', () => {
  let was = 0; for (let i = 0; i <= 2e4; i++) { const p = i / 2e4, r = ratchet(p); assert(r >= was, `a pull of ${p} stops at ${r}, a shorter one at ${was}`); assert.equal(ratchet(r), r); assert(p < 0.05 ? r === p : STEPS.includes(r)); was = r; }
  for (let lv = 1; lv <= 10; lv++) { const most = dial('ram', 'OVER', lv); assert.equal(overdrive(1, true, lv), most); assert.equal(overdrive(1, false, lv), 1); assert(Math.abs(overdrive(1 / most, true, lv) - 1) < 1e-12);
    for (const lead of [-3, 0, 3]) { const v = mog(lead, lv).aim; assert(lead > 0 ? v > 5 && v <= 10 : lead < 0 ? v < 5 && v >= 0 : v === 5); } }
  let l = []; for (const p of [...STEPS, 0.08, 0.08, 1, 0.5]) { l = notch(l, p); assert(l.length <= 3 && new Set(l).size === l.length && l.at(-1) === p); }
});
test('uses at every level: as many as the dial, and the pips drawn at each one left', () => {
  for (let lv = 1; lv <= 10; lv++) {
    const o = newOmen(false, lv); for (; o.left; o.left--) assert.equal(omenLine(o, lv).text.length, dial('seer', 'newOmen().left', lv)); assert(omenLine(o, lv).dim);
    let p = { left: dial('hindsight', 'newPast().left', lv), blind: false }; while (p.left) { p = spendPast(p); assert.doesNotThrow(() => pastLine({ ...p, blind: false }, lv)); }
    let b = { left: dial('airbrake', 'newBrake().left', lv) }; while (b.left) b = spendBrake(b); assert(b.live && !b.armed);
  }
});
test('the count after Soft hands never goes under 0 once the opponent has shot', () => forAll(300, d => {
  const s = { ...newGame(9, 0, d.bool()), phase: 'play', turn: d.int(0, 1), fouls: [d.int(0, 2), d.int(0, 2)] }, r = shot(d, s), n = judge(afterSoft(s), r); assert(n.fouls.every(f => f >= 0 && f < 4), JSON.stringify(n.fouls));
}));
