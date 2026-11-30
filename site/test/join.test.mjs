import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busy, firstRef, joined, say, send, sharer, token } from '../src/join.mjs';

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
  await sharer({ share: async () => { throw new Error('closed'); } }, 'u')(); // a closed sheet is no error
  const label = { textContent: 'Share' }, copied = [];
  await sharer({ clipboard: { writeText: async t => copied.push(t) } }, 'u')(label);
  assert.deepEqual(copied, ['u']); assert.equal(label.textContent, 'Link copied');
  const refused = { textContent: 'Share' };
  await sharer({ clipboard: { writeText: async () => { throw new Error('denied'); } } }, 'u')(refused);
  assert.equal(refused.textContent, 'runout.win'); // a refused copy shows the address
  assert.equal(sharer({}, 'u'), null);
});

test('ref: the first source this tab saw stays, a later different one is added once', () => {
  assert.equal(firstRef('', 'ig'), 'ig');
  assert.equal(firstRef('ig', ''), 'ig');
  assert.equal(firstRef('ig', 'ig'), 'ig');
  assert.equal(firstRef('ig', 'play'), 'ig+play');
  assert.equal(firstRef('ig+play', 'play'), 'ig+play'); // a second match and back
  assert.equal(firstRef('', ''), '');
  assert.equal(firstRef('ig+play', 'ig'), 'ig+play'); // back to a page with the first ref again
  assert.equal(firstRef('x'.repeat(39), 'play'), 'x'.repeat(39)); // no room: no half token
  assert.equal(firstRef('', 'y'.repeat(40)), 'y'.repeat(40));
});
