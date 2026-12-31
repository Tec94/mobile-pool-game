// Run: npm test. The iPhone app's counts (src/account/counts.ts), with the file, the clock and the post faked.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { counter, LIVE } from './counts.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const settle = () => new Promise(r => setImmediate(r));

// disk = counts.json's text, kept between launches; sent = the events of each post; net = what the server answers.
function phone() {
  const p = { disk: null, day: '2027-01-10', net: true, sent: [], saves: true };
  p.launch = (fresh = false, on = true) => {
    const c = counter({ on, load: () => p.disk, save: o => { if (p.saves) p.disk = JSON.stringify(o); return p.saves; }, drop: () => { p.disk = null; }, today: () => p.day,
      post: async body => { const net = p.net; if (net) p.sent.push(...JSON.parse(body).e); return net; } });
    c.boot(fresh); return c;
  };
  p.take = async () => { await settle(); return p.sent.splice(0).map(e => e.slice(1)); };
  return p;
}

test('nothing is sent before the player says yes, or after a no', async () => {
  const p = phone(); let c = p.launch(true);
  c.step('load'); c.step('match'); eq(await p.take(), []); eq(c.asks(), true);
  c.answer(false); c.step('match'); eq(await p.take(), []); eq([c.asks(), c.sends()], [false, false]);
  c = p.launch(); c.step('load'); eq(await p.take(), []); eq(c.asks(), false, 'asked once');
});
test('a yes sends the launch, then each step once a day with the days since the first', async () => {
  const p = phone(); let c = p.launch(true);
  c.step('load'); c.answer(true); c.step('match'); c.step('match'); c.step('paywall');
  eq(await p.take(), [['load', 0], ['match', 0], ['paywall', 0]]);
  c = p.launch(); c.step('load'); c.step('match'); eq(await p.take(), [], 'a second launch of the day');
  p.day = '2027-01-11'; c.step('load'); c.step('match'); eq(await p.take(), [['load', 1], ['match', 1]], 'the app stayed open over the night');
  p.day = '2027-01-17'; c = p.launch(); c.step('load'); eq(await p.take(), [['load', 7]]);
});
test('a player from before the counts is never a new one: no day goes with the steps', async () => {
  const p = phone(); let c = p.launch(false); c.answer(true); eq(await p.take(), [['load', null]]);
  p.day = '2027-01-11'; c = p.launch(true); c.step('load'); eq(await p.take(), [['load', null]]);
});
test('a post holds the step and the day alone, at most five, and no id', async () => {
  const p = phone(), bodies = []; const c = counter({ on: true, load: () => null, save: () => true, drop: () => {}, today: () => p.day, post: async b => { bodies.push(JSON.parse(b)); return true; } });
  c.boot(true); c.answer(true); await settle();
  eq(bodies, [{ e: [['ios', 'load', 0]] }]);
});
test('offline: the steps wait in memory and go with the next one, with the day they were made', async () => {
  const p = phone(), c = p.launch(true); p.net = false;
  c.answer(true); await settle(); c.step('match'); eq(await p.take(), []);
  p.net = true; p.day = '2027-01-11'; c.step('load'); const got = await p.take();
  eq(got.sort(), [['load', 0], ['load', 1], ['match', 0]]);
});
test('switched off later: what waited is dropped too', async () => {
  const p = phone(), c = p.launch(true); p.net = false; c.answer(true); c.answer(false); await settle();
  p.net = true; c.step('match'); eq(await p.take(), []);
  c.answer(true); eq(await p.take(), [], 'the launch of today was counted before: not twice'); c.step('match'); eq(await p.take(), [['match', 0]]);
});
test('a step that is not one of the four is not sent, and a clock set back makes no new player', async () => {
  const p = phone(), c = p.launch(true); c.answer(true); await p.take();
  for (const k of ['boot', 'win', 'loss', 'buy', 'cancel', 'fail', 'nooffer']) c.step(k);
  eq(await p.take(), []);
  p.day = '2027-01-02'; c.step('load'); eq(await p.take(), [['load', null]]);
});
test('a damaged file asks again and starts no new player; a file that cannot be saved still keeps the answer for this run', async () => {
  const p = phone(); p.disk = undefined; let c = p.launch(true); eq(c.asks(), true); c.answer(true); eq(await p.take(), [['load', null]]);
  const q = phone(); q.saves = false; c = q.launch(true); c.answer(false); eq([c.asks(), c.sends()], [false, false]);
});
test('a no that cannot be saved does not leave the old yes for the next launch', async () => {
  const p = phone(); let c = p.launch(true); c.answer(true); await p.take();
  p.saves = false; c.answer(false); p.saves = true; c = p.launch(); c.step('load'); eq([c.asks(), await p.take()], [true, []]);
});
test('off (another platform, the App Clip, a dev build): no question, no file, no post', async () => {
  const p = phone(), c = p.launch(true, false); c.step('load'); c.answer(true); eq(await p.take(), []); eq([c.asks(), p.disk], [false, null]);
});
test('the counts go live only with a privacy page and store answers that describe them', () => {
  const read = f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
  if (!LIVE) return;
  for (const f of ['site/public/privacy.html', 'PRIVACY.md', 'store/privacy-answers.md']) { assert.match(read(f), /play counts/i, f); assert.doesNotMatch(read(f), /apps have no analytics/, f); }
});
