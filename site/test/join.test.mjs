import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busy, firstRef, joined, pageRef, say, send, sharer, token, tracker } from '../src/join.mjs';

test('the page says joined only for a 2xx answer whose JSON says ok: true', async () => {
  assert.equal(await joined(Response.json({ ok: true })), true);
  for (const r of [Response.json({ ok: false }), Response.json({}), new Response('<html>'), new Response(''), Response.json({ ok: true }, { status: 503 }), Response.json({ ok: 'true' })])
    assert.equal(await joined(r), false);
});
test('the page waits at most 800 ms for a Turnstile token, then sends without one', async () => {
  let t = performance.now();
  assert.equal(await token(() => ''), '');
  const waited = performance.now() - t;
  assert.ok(waited >= 700 && waited < 1100, `${waited} ms`);
  t = performance.now(); const ready = t + 250;
  assert.equal(await token(() => (performance.now() > ready ? 'tok' : '')), 'tok');
  assert.ok(performance.now() - t < 500); // a token that comes is sent at once
});
test('each trouble has its own words, from a status or from ?error= after a plain form post', () => {
  const slow = 'Too many tries right now — wait a minute and try again.', bad = 'That email does not look right.', again = 'That did not go through. Try again.';
  for (const [why, words] of [[429, slow], ['slow', slow], [400, bad], ['email', bad], ['body', bad], [503, again], [500, again], ['db', again], ['size', again], ['origin', again], [undefined, again], [200, again]])
    assert.equal(say(why), words, String(why));
  for (const why of ['constructor', '__proto__', 'toString', '1']) assert.equal(say(why), again, why); // ?error= is anyone's text
});
test('the join button and its label come back even when the send throws', async () => {
  const btn = { disabled: false }, label = { textContent: 'Join the waitlist' }; let during;
  await assert.rejects(busy(btn, label, async () => { during = [btn.disabled, label.textContent]; throw Error('getResponse'); }));
  assert.deepEqual(during, [true, 'Joining…']);
  assert.deepEqual([btn.disabled, label.textContent], [false, 'Join the waitlist']);
  await busy(btn, label, async () => {});
  assert.deepEqual([btn.disabled, label.textContent], [false, 'Join the waitlist']);
});
test('a Turnstile that throws is no token: the signup is still sent', async () => {
  assert.equal(await token(() => { throw Error('no widget'); }, 0), '');
});
test('the join post gives up after 10 s, and the page then says it did not go through', async () => {
  const timeout = AbortSignal.timeout; let ms, sent;
  AbortSignal.timeout = n => { ms = n; return AbortSignal.abort(new DOMException('timed out', 'TimeoutError')); };
  const hang = (url, init) => { sent = [url, init]; return new Promise((ok, no) => { if (init.signal.aborted) no(init.signal.reason); init.signal.addEventListener('abort', () => no(init.signal.reason)); }); };
  try {
    const r = await send('{"email":"a@b.co"}', hang);
    assert.equal(r, null); assert.equal(ms, 10000);
    assert.equal(sent[0], '/api/join'); assert.equal(sent[1].method, 'POST'); assert.equal(sent[1].body, '{"email":"a@b.co"}');
    assert.equal(sent[1].headers['content-type'], 'application/json');
    assert.equal(say(r?.status), 'That did not go through. Try again.');
  } finally { AbortSignal.timeout = timeout; }
  const ok = Response.json({ ok: true });
  assert.equal(await send('{}', async () => ok), ok);
});

test('share: the share sheet first, else a copied link, else no button', async () => {
  const got = [];
  await sharer({ share: async d => got.push(d) }, 'https://runout.win/?ref=share')();
  assert.deepEqual(got, [{ title: 'Runout', url: 'https://runout.win/?ref=share' }]);
  await sharer({ share: async d => got.push(d) }, 'u', 'Bank the 1.')(); assert.equal(got.pop().text, 'Bank the 1.');
  await sharer({ share: async () => { throw new Error('closed'); } }, 'u')(); // a closed sheet is no error
  const label = { textContent: 'Share' }, copied = [];
  await sharer({ clipboard: { writeText: async t => copied.push(t) } }, 'u')(label);
  assert.deepEqual(copied, ['u']); assert.equal(label.textContent, 'Link copied');
  await sharer({ clipboard: { writeText: async () => {} } }, 'u')(label); await new Promise(r => setTimeout(r, 2050)); assert.equal(label.textContent, 'Share', 'two quick presses, and the key has its own words again');
  const refused = { textContent: 'Share' };
  await sharer({ clipboard: { writeText: async () => { throw new Error('denied'); } } }, 'https://runout.win/shot/bank?ref=share&n=2')(refused);
  assert.equal(refused.textContent, 'runout.win/shot/bank'); // a refused copy shows the address
  assert.equal(sharer({}, 'u'), null);
});

test('a Ref over 40 characters is other, never cut to a prefix the grammar could take', () => {
  assert.equal(pageRef('comment-' + 'v3-call-it-2'.repeat(3)), 'other');
  assert.equal(pageRef('comment-v3-call-it-2'), 'comment-v3-call-it-2');
  assert.equal(pageRef(''), '');
});
test('ref: the first source this tab saw stays for the visit, so a /play round trip (back on ?ref=play) still credits it', () => {
  assert.equal(firstRef('', 'bio'), 'bio');
  assert.equal(firstRef('bio', 'play'), 'bio');
  assert.equal(firstRef('bio', ''), 'bio');
  assert.equal(firstRef('', 'play'), 'play'); // straight to the free match first: play is the source
  assert.equal(firstRef('', ''), '');
});
test('page events go out at most 5 a post with the page load id and Ref, and nothing when there are none', async () => {
  const sent = [], t = tracker(async (url, body) => { sent.push([url, JSON.parse(body)]); return true; }, 'p', 'bio');
  await t.flush();
  assert.deepEqual(sent, []);
  for (let i = 0; i < 7; i++) t.add('cta', 'play');
  t.add('demo', 'shoot', 2);
  await t.flush(); await t.flush(); await t.flush();
  assert.deepEqual(sent.map(([u, b]) => [u, b.pid, b.ref, b.e.length]), [['/api/e', 'p', 'bio', 5], ['/api/e', 'p', 'bio', 3]]);
  assert.deepEqual(sent[1][1].e.at(-1), ['demo', 'shoot', 2]);
});
test('events leave the queue only after a 2xx: a refused or failed post is sent again on the next flush', async () => {
  const answers = [false, Promise.reject(new Error('offline')), true], sent = [];
  const t = tracker(async (url, body) => { sent.push(JSON.parse(body).e.length); return answers.shift(); }, '', '');
  for (let i = 0; i < 3; i++) t.add('cta', 'play');
  await t.flush(); await t.flush(); await t.flush(); await t.flush();
  assert.deepEqual(sent, [3, 3, 3]);
});
test('a flush while a post is out sends nothing, so no event goes twice', async () => {
  let done, sent = 0;
  const t = tracker(() => { sent++; return new Promise(r => { done = r; }); }, '', '');
  t.add('cta', 'play');
  const first = t.flush(); await t.flush();
  done(true); await first; await t.flush();
  assert.equal(sent, 1);
});
test('a page that cannot send holds at most 20 events', async () => {
  const sent = [], t = tracker(async (url, body) => { sent.push(JSON.parse(body).e.length); return true; }, '', '');
  for (let i = 0; i < 30; i++) t.add('cta', 'share');
  for (let i = 0; i < 6; i++) await t.flush();
  assert.deepEqual(sent, [5, 5, 5, 5]);
});
