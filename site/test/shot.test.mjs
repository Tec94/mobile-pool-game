import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lessonTable, newLessonRec, noteLesson, verdict } from '../../src/learn/lessons.ts';
import { CUE, step, strike } from '../../src/physics/engine.ts';
import { shotTip } from '../../src/render/tip.ts';
import { CUES } from '../../src/progress/cues.ts';
import { AIM, made, sent, SHOTS, why } from '../src/shots.mjs';
import worker from '../worker.js';
import { d1 } from './d1.mjs';

const play = (l, off = 0) => {
  const { B, ids } = lessonTable(l), rec = newLessonRec(), ev = []; let moving = true;
  strike(B[0], { ang: l.ref.ang + off * Math.PI / 180, speed: l.ref.power * CUE.maxSpeed, ...shotTip(l.ref.tip) });
  while (moving) { ev.length = 0; moving = step(B, ev); noteLesson(rec, ev, B, ids); }
  return { ...verdict(l, rec, B[0]), rec, moved: B.some((b, i) => ids[i] === l.goal.pot && (!b.on || b.x !== l.balls[i - 1][1])) };
};
const at = (path, init, env = {}) => worker.fetch(new Request(`https://runout.win${path}`, init), { ASSETS: { fetch: () => new Response('no page', { status: 404 }) }, ...env });

for (const l of SHOTS) test(`${l.name} is made by its ref and by an aim 0.9 degrees off it, and not by the aim the page opens on`, () => {
  assert.deepEqual([play(l), play(l, -0.9), play(l, 0.9), play(l, l.start)].map(v => v.ok), [true, true, true, false]);
});
test('Round the 3 and Jump the 3 need the raised cue', () => {
  for (const id of ['jump', 'masse']) { const l = SHOTS.find(s => s.id === id); assert.equal(play({ ...l, ref: { ...l.ref, tip: { x: 0, y: 0, elev: 0 } } }).ok, false); }
});
test('the aim line is as long as the House Cue\'s', () => { assert.equal(AIM, CUES.house.aim); for (const l of SHOTS) if (l.guide) assert.ok(CUES[l.guide], l.id); assert.equal(SHOTS.find(l => l.id === 'kick').aim, CUES.vernier.aim); });
test('every shot names a lesson page that exists', () => { for (const l of SHOTS) assert.ok(existsSync(new URL(`../public/learn/${l.learn}.html`, import.meta.url)), l.id); });

test('a shot page says how many tries the sender took, from a whole number of 1 to 99 only', async () => {
  const title = async q => (await (await at(`/shot/bank${q}`)).text()).match(/og:title" content="([^"]*)"/)[1];
  assert.equal(await title('?n=1'), 'Bank the 1. Made first try. Can you?'); assert.equal(await title('?n=99'), `Bank the 1. ${made(99)} Can you?`);
  for (const n of ['', '0', '007', '100', '-1', '1.5', '3"><script>alert(1)</script>', 'you%20win']) assert.equal(await title(`?n=${n}`), 'Bank the 1. Can you make this shot?', n);
});
test('a made shot is sent with its tries, which the page it opens reads back', async () => {
  assert.equal(sent(SHOTS[0], 3), '/shot/bank?ref=share&n=3'); assert.equal(sent(SHOTS[0], 250), '/shot/bank?ref=share&n=99');
  for (const end of ['', '.', ')']) assert.match(await (await at(sent(SHOTS[0], 3) + end)).text(), /og:title" content="Bank the 1. Made in 3 tries. Can you\?"/);
});
test('a miss says why in the heading, in the two lines kept for it', () => {
  const said = (id, off) => { const l = SHOTS.find(s => s.id === id), v = play(l, off); return v.ok ? 'made' : why(l, v.say, v.rec, v.moved); };
  assert.equal(said('kick', -6), 'The cue ball hit the 2 first.'); assert.equal(said('masse', -12), 'The cue ball hit the 3 first.');
  for (const l of SHOTS) for (let off = -60; off <= 60; off += 3) { const say = said(l.id, off); assert.ok(say.length <= 32, `${l.id} ${off}: ${say}`); }
});
test('a ball met from behind, off a cushion, is a miss of the ball to pot; a 9 that never moved was missed', () => {
  const rec = { first: 3, kick: true, pots: [] }, [masse, nine] = ['masse', 'nine'].map(id => SHOTS.find(s => s.id === id));
  assert.equal(why(masse, 'The cue ball hit the 3 first. x', rec, false), 'The cue ball missed the 1.'); assert.equal(why(masse, 'The cue ball hit the 3 first. x', { ...rec, kick: false }, false), 'The cue ball hit the 3 first.');
  assert.equal(why(nine, 'The 9 missed the pocket. x', { first: 1, pots: [] }, false), 'The 1 missed the 9.'); assert.equal(why(nine, 'The 9 missed the pocket. x', { first: 1, pots: [] }, true), 'The 9 missed the pocket.');
});
test('a made shot beats the tries it was sent with, when it took fewer', () => {
  assert.deepEqual([made(2, 3), made(3, 3), made(4, 3), made(1, NaN)], ['Made in 2 tries. You beat 3.', 'Made in 3 tries. A tie.', 'Made in 4 tries.', 'Made first try.']);
});
test('a shot page runs no script but the site\'s own and the visit counter', async () => {
  assert.match((await at('/shot/bank')).headers.get('content-security-policy'), /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
});
test('a shot page keeps the ref in its links, as the site knows it, and never text from the address', async () => {
  const html = async ref => (await at(`/shot/bank?ref=${ref}`)).text();
  const share = await html('share'); assert.ok(share.includes('href="/shot/kick?ref=share"') && share.includes('href="/get?ref=share"'));
  const odd = await html('"><img src=x>'); assert.ok(!odd.includes('src=x')); assert.ok(odd.includes('href="/get'));
});
test('a visit to a shot page is counted, a HEAD is not, and no other address is a shot', async () => {
  const ok = { limit: async () => ({ success: true }) }, env = { DB: d1(), ELIMIT: ok, ETOTAL: ok };
  const rows = () => env.DB.db.prepare('SELECT name, k, ref FROM events').all().map(r => ({ ...r }));
  for (const p of ['/shot/bank.', '/shot/bank/']) assert.equal((await at(p, {}, env)).status, 200, p);
  assert.equal((await at('/shot/bank?ref=share', {}, env)).status, 200);
  assert.deepEqual(rows(), [null, null, 'share'].map(ref => ({ name: 'page_view', k: '/shot/bank', ref })));
  const head = await at('/shot/bank', { method: 'HEAD' }, env); assert.equal(head.status, 200); assert.match(head.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(rows().length, 3);
  for (const p of ['/shot/', '/shot/nope', '/shot/__proto__', '/shot/bank/x']) assert.equal((await at(p)).status, 404, p);
});
test('a lesson on a shot leads to that shot, which is free, and the lesson list and the home page have them all', () => {
  const read = f => readFileSync(new URL(`../public/learn/${f}.html`, import.meta.url), 'utf8');
  for (const l of SHOTS) { assert.ok(read(l.learn).includes(`href="/shot/${l.id}"`), l.id); assert.ok(read('index').includes(`href="/shot/${l.id}"`), l.id); }
  const home = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'); for (const l of SHOTS) assert.ok(home.includes(`<a href="/shot/${l.id}">${l.name.slice(0, -1)}</a>`), l.id);
  for (const f of ['jump-shot', 'masse-shot']) assert.doesNotMatch(read(f), /Learn lesson/); // those two are locked in the free game (src/account/unlock.ts)
});
