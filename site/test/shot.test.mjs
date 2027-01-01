import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lessonTable, newLessonRec, noteLesson, verdict } from '../../src/learn/lessons.ts';
import { CUE, step, strike } from '../../src/physics/engine.ts';
import { shotTip } from '../../src/render/tip.ts';
import { made, SHOTS } from '../src/shots.mjs';
import worker from '../worker.js';
import { d1 } from './d1.mjs';

const play = (l, off = 0) => {
  const { B, ids } = lessonTable(l), rec = newLessonRec(), ev = []; let moving = true;
  strike(B[0], { ang: l.ref.ang + off * Math.PI / 180, speed: l.ref.power * CUE.maxSpeed, ...shotTip(l.ref.tip) });
  while (moving) { ev.length = 0; moving = step(B, ev); noteLesson(rec, ev, B, ids); }
  return verdict(l, rec, B[0]).ok;
};
const at = (path, init, env = {}) => worker.fetch(new Request(`https://runout.win${path}`, init), { ASSETS: { fetch: () => new Response('no page', { status: 404 }) }, ...env });

for (const l of SHOTS) test(`${l.name} is made by its ref and by an aim 0.2 degrees off it, and not by the aim the page opens on`, () => {
  assert.deepEqual([play(l), play(l, -0.2), play(l, 0.2), play(l, l.start)], [true, true, true, false]);
});
test('Round the 3 and Jump the 3 need the raised cue', () => {
  for (const id of ['jump', 'masse']) { const l = SHOTS.find(s => s.id === id); assert.equal(play({ ...l, ref: { ...l.ref, tip: { x: 0, y: 0, elev: 0 } } }), false); }
});
test('every shot names a lesson page that exists', () => { for (const l of SHOTS) assert.ok(existsSync(new URL(`../public/learn/${l.learn}.html`, import.meta.url)), l.id); });

test('a shot page says how many tries the sender took, from a whole number of 1 to 99 only', async () => {
  const title = async q => (await (await at(`/shot/bank${q}`)).text()).match(/og:title" content="([^"]*)"/)[1];
  assert.equal(await title('?n=1'), 'Bank the 1. Made first try. Can you?'); assert.equal(await title('?n=99'), `Bank the 1. ${made(99)} Can you?`);
  for (const n of ['', '0', '007', '100', '-1', '1.5', '3"><script>alert(1)</script>', 'you%20win']) assert.equal(await title(`?n=${n}`), 'Bank the 1. Can you make this shot?', n);
});
test('a shot page keeps the ref in its links, as the site knows it, and never text from the address', async () => {
  const html = async ref => (await at(`/shot/bank?ref=${ref}`)).text();
  const share = await html('share'); assert.ok(share.includes('href="/shot/kick?ref=share"') && share.includes('href="/get?ref=share"'));
  const odd = await html('"><img src=x>'); assert.ok(!odd.includes('src=x')); assert.ok(odd.includes('href="/get'));
});
test('a visit to a shot page is counted, a HEAD is not, and no other address is a shot', async () => {
  const ok = { limit: async () => ({ success: true }) }, env = { DB: d1(), ELIMIT: ok, ETOTAL: ok };
  const rows = () => env.DB.db.prepare('SELECT name, k, ref FROM events').all().map(r => ({ ...r }));
  assert.equal((await at('/shot/bank?ref=share', {}, env)).status, 200);
  assert.deepEqual(rows(), [{ name: 'page_view', k: '/shot/bank', ref: 'share' }]);
  const head = await at('/shot/bank', { method: 'HEAD' }, env); assert.equal(head.status, 200); assert.match(head.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(rows().length, 1);
  for (const p of ['/shot/', '/shot/nope', '/shot/__proto__', '/shot/bank/']) assert.equal((await at(p)).status, 404, p);
});
test('a lesson on a shot leads to that shot, which is free, and the lesson list has them all', () => {
  const read = f => readFileSync(new URL(`../public/learn/${f}.html`, import.meta.url), 'utf8');
  for (const l of SHOTS) { assert.ok(read(l.learn).includes(`href="/shot/${l.id}"`), l.id); assert.ok(read('index').includes(`href="/shot/${l.id}"`), l.id); }
  for (const f of ['jump-shot', 'masse-shot']) assert.doesNotMatch(read(f), /Learn lesson/); // those two are locked in the free game (src/account/unlock.ts)
});
