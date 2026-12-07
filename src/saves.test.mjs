// Run: npm test. The order of a save and its pay (src/saves.ts): nothing is held or paid that is not on disk.
import assert from 'node:assert';
import { lostLine, nextSaved, payFirst, payOnce, startAgain } from './saves.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

{ // a lesson passed: A was passed before, B is passed now
  const disk = [], save = ok => r => (ok ? (disk.push(r), true) : false);
  let paid = 0; const pay = ok => () => (paid++, { saved: ok });
  eq([payOnce(['A', 'B'], ['A'], save(false), pay(true)), paid], [{ hold: ['A'], saved: false, gained: null }, 0], 'the pass not saved: not held, not paid');
  eq(payOnce(['A', 'B'], ['A'], save(true), pay(false)), { hold: ['A'], saved: false, gained: null }, 'the pay not saved: the pass goes back on disk and is not held');
  eq(disk, [['A', 'B'], ['A']], 'saved, then put back');
  const once = (r => (r.length === 2 ? (disk.push(r), true) : false));
  eq(payOnce(['A', 'B'], ['A'], once, pay(false)).hold, ['A', 'B'], 'the put-back fails too: held as on disk, unpaid, never paid twice');
  eq(payOnce(['A', 'B'], ['A'], save(true), pay(true)), { hold: ['A', 'B'], saved: true, gained: { saved: true } }, 'all saved: held and paid');
  eq(payOnce(['A', 'B'], ['A'], save(true), () => null), { hold: ['A', 'B'], saved: true, gained: null }, 'nothing to pay: held');
  console.log('saves: a record that pays once');
}
{ // a new tournament run: the old run's pay mark is gone once the new run is saved, so its pay must be saved first
  let runs = 0; const start = () => runs++;
  eq([payFirst({ saved: false }, start), runs], [false, 0], 'the old pay not saved: no new run');
  eq([payFirst({ saved: true }, start), payFirst(null, start), runs], [true, true, 2], 'paid, or nothing owed: the new run starts');
  console.log('saves: the old run is paid first');
}
{ // start again: lessons or stars reset while the profile keeps their pay are marked in it first, so they never pay twice
  const run = (hurt, whole, fail = '') => { const did = []; const io = k => (...a) => (did.push(a.length ? [k, ...a] : k), k !== fail);
    return [startAgain(hurt, typeof whole === 'boolean' ? { profile: whole, stash: false } : whole, { reset: io('reset'), mark: io('mark'), learn: io('learn'), stars: io('stars') }), did]; };
  eq(run({ learn: true, stars: false }, false), [{ learn: false, stars: false }, [['mark', ['learn']], 'learn']], 'only the lessons damaged: marked, then reset');
  eq(run({ learn: true, stars: true }, false, 'mark'), [{ learn: true, stars: true }, [['mark', ['learn', 'stars']]]], 'the mark not saved: nothing reset, still damaged');
  eq(run({ learn: false, stars: true }, false, 'stars'), [{ learn: false, stars: true }, [['mark', ['stars']], 'stars']], 'the reset not saved: still damaged');
  eq(run({ learn: true, stars: true }, true), [{ learn: false, stars: false }, ['reset', 'learn', 'stars']], 'the profile damaged too: all new, no mark, so play pays');
  eq(run({ learn: false, stars: false }, true), [{ learn: false, stars: false }, ['reset']], 'only the profile damaged');
  // the stash damaged, the profile kept: the stash is started again first (play saves nothing while it is damaged), then the mark
  eq(run({ learn: true, stars: false }, { profile: false, stash: true }), [{ learn: false, stars: false }, ['reset', ['mark', ['learn']], 'learn']], 'the stash and the lessons damaged: reset, marked, then the lessons reset');
  eq(run({ learn: false, stars: false }, { profile: false, stash: true }), [{ learn: false, stars: false }, ['reset']], 'only the stash damaged');
  eq(run({ learn: true, stars: false }, { profile: false, stash: true }, 'reset'), [{ learn: true, stars: false }, ['reset']], 'the stash reset not saved: no mark, the lessons still damaged');
  console.log('saves: start again');
}
{ // the Home alert names what is not saved: all play only when the profile (or the stash) is damaged
  const P = { profile: true, stash: false }, none = { profile: false, stash: false }, D = { profile: false, stash: true };
  eq(lostLine(none, false, false), '', 'nothing damaged: no alert');
  assert.match(lostLine(P, true, false), /play saves nothing/, 'the profile damaged: no play is saved');
  eq(lostLine(P, false, false), lostLine({ profile: true, stash: true }, false, false), 'the profile damaged: its line, whatever the stash');
  const learn = lostLine(none, true, false), stars = lostLine(none, false, true), both = lostLine(none, true, true);
  assert(!/play saves nothing/.test(learn + stars + both), 'the profile intact: other play still saves');
  assert(/lessons/.test(learn) && !/scenario/.test(learn), 'only the lessons'); assert(/scenario/.test(stars) && !/lesson/.test(stars), 'only the stars');
  assert(/lessons/.test(both) && /scenario/.test(both), 'both');
  // only the stash damaged: the diamonds are named, and the coins, XP and cues are said to be safe, not lost
  const dia = lostLine(D, false, false);
  assert(/diamonds could not be read/.test(dia) && /play saves nothing/.test(dia) && /coins, XP and cues are safe/.test(dia) && !/progress/.test(dia), dia);
  const dia2 = lostLine(D, true, false);
  assert(/diamonds and lessons could not be read/.test(dia2) && /coins, XP and cues are safe/.test(dia2), dia2);
  console.log('saves: the Home alert');
}
{ // the Maxxed's pick changes only when saved
  eq([nextSaved('aim', () => false), nextSaved('aim', () => true)], ['aim', 'power'], 'not saved: the pick stays; saved: the next');
  const asked = []; nextSaved('power', p => (asked.push(p), true)); eq(asked, ['spin'], 'the next pick is saved');
  console.log('saves: the Maxxed pick');
}
