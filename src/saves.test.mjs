// Run: npm test. The order of a save and its pay (src/saves.ts): nothing is held or paid that is not on disk.
import assert from 'node:assert';
import { payOnce } from './saves.ts';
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
