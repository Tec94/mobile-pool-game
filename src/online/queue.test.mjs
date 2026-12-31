// Run: npm test. The client's side of the quick queue (queue.ts), fed the shared protocol fixtures as the server sends them.
import assert from 'node:assert';
import test from 'node:test';
import { LEAVE_MS, start, step } from './queue.ts';
import { valid } from './fixtures.ts';
import { AI_OFFER_MS } from './protocol.ts';

const hello = valid.find(m => m.t === 'hello' && m.id), match = valid.find(m => m.t === 'match'), left = valid.find(m => m.t === 'left');
const T = 1_000_000;
// Feed messages in order: the last state and every message sent.
const feed = (q, ...msgs) => msgs.reduce((o, m) => { const r = step(o.q, m); return { q: r.q, send: [...o.send, ...r.send] }; }, { q, send: [] });
const searching = () => feed(start(hello, T), { t: 'open' }).q;

test('the socket open, the hello goes out; the AI match is offered only once the search is AI_OFFER_MS old', () => {
  const { q, send } = feed(start(hello, T), { t: 'open' }, { t: 'tick', at: T + AI_OFFER_MS - 1 });
  assert.deepStrictEqual([q.phase, q.offer, send], ['search', false, [hello]]);
  assert.strictEqual(feed(q, { t: 'tick', at: T + AI_OFFER_MS }).q.offer, true);
});

test('a player found takes the player to the match', () => {
  assert.deepStrictEqual(feed(searching(), match).q.phase, 'match');
  assert.strictEqual(feed(searching(), match).q.match, match.match);
});

test('the AI match: the client leaves the queue and starts it only once the server says left', () => {
  const offered = feed(searching(), { t: 'tick', at: T + AI_OFFER_MS }).q;
  const r = feed(offered, { t: 'ai' });
  assert.deepStrictEqual([r.q.phase, r.send], ['leaving', [{ t: 'leave' }]]);
  assert.deepStrictEqual(feed(r.q, { t: 'ai' }).send, [], 'asked once');
  assert.strictEqual(feed(r.q, left).q.phase, 'ai');
  assert.strictEqual(feed(r.q, left, match).q.phase, 'ai', 'started: nothing takes it back');
});

test('a player found before the server says left takes over from the AI match', () => {
  const leaving = feed(searching(), { t: 'tick', at: T + AI_OFFER_MS }, { t: 'ai' }).q;
  const { q } = feed(leaving, match, left);
  assert.deepStrictEqual([q.phase, q.match], ['match', match.match]);
});

test('no AI match before the offer, and none after a match is found', () => {
  assert.deepStrictEqual(feed(searching(), { t: 'ai' }, left), { q: searching(), send: [] });
  const found = feed(searching(), { t: 'tick', at: T + AI_OFFER_MS }, match).q;
  assert.deepStrictEqual(feed(found, { t: 'ai' }, left).q.phase, 'match');
});

test('leaving, a socket closed with no match starts the AI match; with the socket down the tap starts it at once', () => {
  const leaving = feed(searching(), { t: 'tick', at: T + AI_OFFER_MS }, { t: 'ai' }).q;
  assert.strictEqual(feed(leaving, { t: 'closed', code: 1006 }).q.phase, 'ai');
  const down = feed(searching(), { t: 'tick', at: T + AI_OFFER_MS }, { t: 'closed', code: 1006 });
  assert.deepStrictEqual([down.q.phase, down.q.stop], ['search', false], 'a drop: the app opens the socket again');
  assert.deepStrictEqual(feed(down.q, { t: 'ai' }), { q: { ...down.q, phase: 'ai' }, send: [] });
});

test('a refusal for good (4400) stops the search with the server\'s reason; the AI match is still offered', () => {
  const err = { t: 'error', error: 'version', message: 'This copy of Runout is out of date. Update it to play online.' };
  const { q } = feed(searching(), err, { t: 'closed', code: 4400 });
  assert.deepStrictEqual([q.phase, q.stop, q.error, q.say], ['search', true, 'version', err.message]);
  assert.deepStrictEqual(feed(q, { t: 'ai' }).q.phase, 'ai', 'no queue to leave');
});

test('the server down: its reason shows until the socket is open again', () => {
  const err = { t: 'error', error: 'down', message: 'The match server could not answer. Trying again…' };
  const { q } = feed(searching(), err, { t: 'closed', code: 1011 });
  assert.deepStrictEqual([q.stop, q.say], [false, err.message]);
  assert.deepStrictEqual(feed(q, { t: 'open' }).q.say, '');
});

test('no answer to the leave in LEAVE_MS: the AI match starts (the app then closes the socket)', () => {
  const offered = feed(searching(), { t: 'tick', at: T + AI_OFFER_MS }).q;
  const leaving = feed(offered, { t: 'ai', at: T + AI_OFFER_MS + 100 }).q;
  assert.strictEqual(feed(leaving, { t: 'tick', at: T + AI_OFFER_MS + 100 + LEAVE_MS - 1 }).q.phase, 'leaving');
  assert.strictEqual(feed(leaving, { t: 'tick', at: T + AI_OFFER_MS + 100 + LEAVE_MS }).q.phase, 'ai');
});

test('every state the search can reach (all walked): it ends once, asks to leave once, and a wait is never stuck', () => {
  const times = [0, AI_OFFER_MS - 1, AI_OFFER_MS, AI_OFFER_MS + LEAVE_MS - 1, AI_OFFER_MS + LEAVE_MS, AI_OFFER_MS + 2 * LEAVE_MS].map(t => T + t), rank = { search: 0, leaving: 1, ai: 2, match: 2 };
  const seen = new Map(), key = (q, i) => JSON.stringify([q.phase, q.asked, q.offer, q.up, q.stop, q.match, q.error, i]), first = start(hello, T), todo = [[first, 0]]; seen.set(key(first, 0), first);
  while (todo.length) {
    const [q, i] = todo.pop(), at = times[i];
    // What can come: the socket opens only when it is down and not stopped for good, and the server speaks only while it is up.
    const msgs = [{ t: 'tick', at }, { t: 'ai', at }, ...(q.up ? [match, left, { t: 'error', error: 'busy', message: 'x' }, { t: 'closed', code: 1006 }, { t: 'closed', code: 4400 }] : q.stop ? [] : [{ t: 'open' }, { t: 'closed', code: 1006 }])];
    for (const [m, j] of [...msgs.map(m => [m, i]), ...(i + 1 < times.length ? [[{ t: 'tick', at: times[i + 1] }, i + 1]] : [])]) {
      const { q: n, send } = step(q, m), why = `${q.phase} + ${m.t} -> ${n.phase}`;
      assert(rank[n.phase] >= rank[q.phase], `${why}: goes back`); if (rank[q.phase] === 2) assert(n === q && !send.length, `${why}: an ended search moves`);
      assert.equal(n.phase === 'match', !!n.match, `${why}: a match without its code`); if (m === match && rank[q.phase] < 2) assert.equal(n.phase, 'match', `${why}: a player found is lost`);
      if (n.phase === 'ai' && q.phase === 'search') assert(m.t === 'ai' && !q.up && (q.offer || q.stop), `${why}: an AI match while the server still holds the player`);
      if (n.phase === 'leaving') assert(n.up && n.asked, `${why}: waits for an answer with no socket`);
      assert.deepEqual(send, m.t === 'open' && rank[q.phase] < 2 ? [hello] : q.phase === 'search' && n.phase === 'leaving' ? [{ t: 'leave' }] : [], why);
      if (n.phase === 'leaving') assert.equal(step(n, { t: 'tick', at: n.asked + LEAVE_MS }).q.phase, 'ai', `${why}: stuck`);
      if (n.phase === 'search') assert.notEqual(step(step(n, { t: 'tick', at: T + AI_OFFER_MS }).q, { t: 'ai', at: T + AI_OFFER_MS }).q.phase, 'search', `${why}: no way to the AI match`);
      if (!seen.has(key(n, j))) { seen.set(key(n, j), n); todo.push([n, j]); }
    }
  }
  assert(new Set([...seen.values()].map(q => q.phase)).size === 4 && seen.size > 50, `${seen.size} states`);
});
