import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import { invalid, valid } from '../../src/online/fixtures.ts';
import { FROM_CLIENT, parse } from '../../src/online/protocol.ts';

// A test-only Durable Object (the match server is its own ticket): two seats; a client's protocol message goes to the
// other seat and is kept in storage, a bad one (or a server-only kind) gets an error back; 45 s after the first message both seats get a clock message.
// Relay.live is the newest instance: an event delivered to an evicted one fails the test.
class Relay {
  constructor(ctx) { this.ctx = ctx; Relay.live = this; }
  awake() { assert.equal(this, Relay.live, 'an evicted instance got an event'); }
  async fetch(req) {
    const seat = +new URL(req.url).searchParams.get('seat'), [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [`seat${seat}`]);
    server.serializeAttachment({ seat });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, text) {
    this.awake();
    const m = parse(JSON.parse(text)), { seat } = ws.deserializeAttachment(), { storage } = this.ctx;
    if (typeof m === 'string' || !FROM_CLIENT.has(m.t)) return ws.send(JSON.stringify({ t: 'error', error: 'bad', message: typeof m === 'string' ? m : 'not a client message' }));
    send(this.ctx.getWebSockets(`seat${1 - seat}`), text);
    const n = ((await storage.get('count')) ?? 0) + 1;
    await storage.put({ count: n, [`msg:${String(n).padStart(3, '0')}`]: m });
    if ((await storage.getAlarm()) === null) await storage.setAlarm(Date.now() + 45000);
  }
  async webSocketClose(ws, code, reason) {
    this.awake();
    send(this.ctx.getWebSockets(), JSON.stringify({ t: 'error', error: 'gone', message: `${code} ${reason}` }));
  }
  async alarm() { this.awake(); send(this.ctx.getWebSockets(), JSON.stringify({ t: 'clock', at: Date.now() })); }
}
// Only to open sockets: the one closing is still listed during its own webSocketClose, and a send on it throws.
const send = (list, text) => { for (const o of list) if (o.readyState === WebSocket.OPEN) o.send(text); };
const seats = async h => [await h.connect('/?seat=0'), await h.connect('/?seat=1')];

test('two sockets: a client message reaches the other seat and storage; an invalid or server-only one comes back as an error', async t => {
  const h = durable(t, Relay), [a, b] = await seats(h), mine = valid.filter(m => FROM_CLIENT.has(m.t));
  for (const m of valid) await a.send(JSON.stringify(m));
  assert.deepEqual(b.got.map(s => JSON.parse(s)), mine);
  assert.deepEqual(a.got.map(s => JSON.parse(s).message), valid.filter(m => !FROM_CLIENT.has(m.t)).map(() => 'not a client message'));
  for (const m of invalid) await b.send(JSON.stringify(m));
  assert.equal(b.got.length, mine.length + invalid.length);
  assert.ok(b.got.slice(mine.length).every(s => JSON.parse(s).error === 'bad'));
  assert.equal(await h.storage.get('count'), mine.length);
  assert.deepEqual([...(await h.storage.list({ prefix: 'msg:' })).values()], mine);
});

test('storage: one key or many, list by prefix, newest first and a limit', async t => {
  const { storage } = durable(t, Relay);
  const a = { n: 1 }; await storage.put('a', a); await storage.put({ b: 2, c: [3], d: 4 });
  a.n = 2; // a value is stored and read as a structured clone
  assert.deepEqual(await storage.get('a'), { n: 1 });
  assert.deepEqual(await storage.get('a'), { n: 1 });
  assert.equal(await storage.get('zz'), undefined);
  assert.deepEqual(await storage.get(['a', 'zz', 'c']), new Map([['a', { n: 1 }], ['c', [3]]]));
  const kept = await storage.get('c'); kept.push(9);
  assert.deepEqual(await storage.get('c'), [3]);
  assert.deepEqual([...(await storage.list({ reverse: true, limit: 2 })).keys()], ['d', 'c']);
  assert.equal(await storage.delete('a'), true); assert.equal(await storage.delete('a'), false);
  assert.equal(await storage.delete(['b', 'c', 'zz']), 2);
  assert.deepEqual(await storage.list(), new Map([['d', 4]]));
});

test('the alarm fires at its time, once, and only then', async t => {
  const h = durable(t, Relay), [a, b] = await seats(h), clock = s => JSON.parse(s).at;
  await a.send(JSON.stringify(valid[0]));
  const at = await h.storage.getAlarm();
  await h.advance(44999);
  assert.deepEqual([a.got, b.got.length], [[], 1]);
  await h.advance(50000); // past it: the handler runs with the clock at the alarm's time
  assert.deepEqual([a.got.map(clock), b.got.slice(1).map(clock)], [[at], [at]]);
  assert.equal(await h.storage.getAlarm(), null);
  await h.advance(100000);
  assert.equal(a.got.length, 1);
  await a.send(JSON.stringify(valid[0]));
  await h.advance(45000); // exactly to it
  assert.deepEqual(a.got.map(clock), [at, at + 194999]);
  await a.send(JSON.stringify(valid[0])); await h.storage.deleteAlarm(); await h.advance(100000);
  assert.equal(a.got.length, 2);
});

test('hibernation: a new instance gets every event, and keeps the sockets, their attachments and storage', async t => {
  const h = durable(t, Relay), [a, b] = await seats(h);
  await a.send(JSON.stringify(valid[0]));
  const before = Relay.live;
  h.hibernate();
  assert.notEqual(Relay.live, before, 'the constructor ran again');
  await b.send(JSON.stringify(valid[1]));
  await h.advance(45000);
  await a.close();
  const t2 = s => JSON.parse(s).t;
  assert.deepEqual([a.got.map(t2), b.got.map(t2)], [['shot', 'clock'], ['hello', 'clock', 'error']]);
  assert.equal(await h.storage.get('count'), 2);
});

test('a socket that closes is gone from the list and the other seat hears', async t => {
  const h = durable(t, Relay), [a, b] = await seats(h);
  await a.close(1000, 'bye');
  assert.deepEqual(b.got.map(s => JSON.parse(s)), [{ t: 'error', error: 'gone', message: '1000 bye' }]);
  await b.send(JSON.stringify(valid[0]));
  assert.equal(a.got.length, 0);
  assert.equal(a.readyState, 3);
  assert.throws(() => a.send('{}'), /closed/);
});

// The harness's own rules, each as the runtime behaves. probe(handlers) is a bare DO: every socket it accepts takes the
// URL's tag= values as tags, and init() runs in the constructor.
function probe(handlers = {}) {
  class Probe {
    constructor(ctx) { this.ctx = ctx; this.init?.(); }
    async fetch(req) {
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server, new URL(req.url).searchParams.getAll('tag'));
      return new Response(null, { status: 101, webSocket: client });
    }
  }
  Object.assign(Probe.prototype, handlers);
  return Probe;
}

test('events reach the object one at a time: a read-modify-write per message loses nothing', async t => {
  const h = durable(t, probe({ async webSocketMessage() { const n = (await this.ctx.storage.get('n')) ?? 0; await this.ctx.storage.put('n', n + 1); } }));
  const [a, b] = [await h.connect(), await h.connect()];
  await Promise.all([a.send('1'), b.send('2'), a.send('3')]);
  assert.equal(await h.storage.get('n'), 3);
});

test('blockConcurrencyWhile in the constructor holds events until it is done', async t => {
  const seen = [];
  const h = durable(t, probe({
    init() { this.ctx.blockConcurrencyWhile(async () => { await new Promise(r => setImmediate(r)); this.ready = true; }); },
    webSocketMessage() { seen.push(this.ready); },
  }));
  const a = await h.connect();
  h.hibernate();
  await a.send('x');
  assert.deepEqual(seen, [true]);
});

test('a throwing alarm is retried 2 s after, doubling, 6 times, then dropped; advance() does not reject', async t => {
  const calls = [];
  const h = durable(t, probe({ async alarm(info) { calls.push([Date.now(), info]); throw Error('down'); } })), t0 = Date.now();
  await h.storage.setAlarm(t0 + 1000);
  await h.advance(10 * 60 * 1000);
  assert.deepEqual(calls.map(([at]) => at - t0), [1000, 3000, 7000, 15000, 31000, 63000, 127000]);
  assert.deepEqual(calls.map(([, info]) => info), calls.map((_, n) => ({ retryCount: n, isRetry: n > 0 })));
  assert.equal(await h.storage.getAlarm(), null);
  assert.deepEqual(h.alarmErrors.map(e => e.message), Array(7).fill('down'));
});

test('a retried alarm that then succeeds runs no more', async t => {
  let fail = 1; const calls = [];
  const h = durable(t, probe({ async alarm(info) { calls.push(info.retryCount); if (fail-- > 0) throw Error('once'); } }));
  await h.storage.setAlarm(Date.now() + 1);
  await h.advance(1);
  assert.equal(await h.storage.getAlarm(), Date.now() + 2000, 'the retry is the alarm getAlarm() shows');
  await h.advance(60000);
  assert.deepEqual(calls, [0, 1]);
});

test('setAlarm on a class with no alarm() throws, as the runtime does', async t => {
  const h = durable(t, probe());
  await assert.rejects(h.storage.setAlarm(Date.now() + 1000), /alarm\(\)/);
});

test('the clock: Date.now() and new Date() both follow advance()', async t => {
  const h = durable(t, probe({ alarm() {} })), t0 = Date.now();
  assert.equal(new Date().getTime(), t0);
  await h.advance(5000);
  assert.deepEqual([Date.now(), +new Date()], [t0 + 5000, t0 + 5000]);
});

test('storage.list: start, startAfter and end on sorted keys', async t => {
  const { storage } = durable(t, probe()), keys = async o => [...(await storage.list(o)).keys()];
  await storage.put({ a: 1, b: 2, c: 3, d: 4 });
  assert.deepEqual(await keys({ start: 'b' }), ['b', 'c', 'd']);
  assert.deepEqual(await keys({ startAfter: 'b' }), ['c', 'd']);
  assert.deepEqual(await keys({ end: 'c' }), ['a', 'b']);
  assert.deepEqual(await keys({ start: 'b', end: 'd', reverse: true }), ['c', 'b']);
});

test('sockets: send takes text or bytes; close happens once and never with a reserved code', async t => {
  const got = [], closes = [];
  const h = durable(t, probe({ webSocketMessage(ws, m) { got.push(m); }, webSocketClose(ws, ...c) { closes.push(c); } })), a = await h.connect();
  assert.throws(() => a.send({ t: 'hello' }), TypeError);
  await a.send('x'); await a.send(new Uint8Array([1])); await a.send(new ArrayBuffer(2));
  assert.equal(got.length, 3);
  for (const code of [999, 1004, 1005, 1006, 1015, 5000]) assert.throws(() => a.close(code), { name: 'InvalidAccessError' }, String(code));
  assert.equal(a.readyState, WebSocket.OPEN);
  await a.close(4000, 'done'); await a.close(4000, 'again');
  assert.deepEqual(closes, [[4000, 'done', true]]);
});

test('a dropped connection: the object hears 1006, not clean', async t => {
  const closes = [];
  const h = durable(t, probe({ webSocketClose(ws, ...c) { closes.push(c); } })), a = await h.connect();
  await a.drop();
  assert.deepEqual([closes, a.readyState], [[[1006, '', false]], WebSocket.CLOSED]);
});

test('the server closes: the client end sees its code and reason; the app answers, and the object hears that close after', async t => {
  const seen = [], closes = [];
  const h = durable(t, probe({
    webSocketMessage(ws) { ws.close(4001, 'kicked'); seen.push(ws.readyState, this.ctx.getWebSockets().length); },
    webSocketClose(ws, ...c) { closes.push([...c, ws.readyState]); },
  }));
  const a = await h.connect();
  await a.send('x');
  assert.deepEqual([a.readyState, a.closeCode, a.closeReason], [WebSocket.CLOSED, 4001, 'kicked']);
  assert.deepEqual(seen, [WebSocket.CLOSING, 1], 'closing, still listed, in the event that closed it');
  assert.deepEqual(closes, [[4001, 'kicked', true, WebSocket.CLOSED]]);
  assert.equal(h.obj.ctx.getWebSockets().length, 0);
  const b = await h.connect(); b.answers = false; // an app gone with no close
  await b.send('x');
  assert.deepEqual([closes.length, h.obj.ctx.getWebSockets().map(w => w.readyState)], [1, [WebSocket.CLOSING]], 'never answered: still listed');
});

test('the closing socket is listed, closed, in its own webSocketClose: an unguarded broadcast throws, as on Cloudflare', async t => {
  const h = durable(t, probe({ webSocketClose() { for (const o of this.ctx.getWebSockets()) o.send('bye'); } }));
  const a = await h.connect(); await h.connect();
  await assert.rejects(a.close(), /closed/);
  assert.equal(h.obj.ctx.getWebSockets().length, 1, 'and it is gone once the handler returns');
});

test('tags (at most 10 of 256 characters) and getTags; the attachment at most 16 KB; ctx.id stays across hibernation', async t => {
  const h = durable(t, probe()), a = await h.connect('/?tag=x&tag=y');
  const [s] = h.obj.ctx.getWebSockets();
  assert.deepEqual(h.obj.ctx.getTags(s), ['x', 'y']);
  await assert.rejects(h.connect(`/?${Array(11).fill('tag=t').join('&')}`), /tags/);
  await assert.rejects(h.connect(`/?tag=${'t'.repeat(257)}`), /tag/);
  assert.throws(() => s.serializeAttachment('x'.repeat(17000)), /16384/);
  s.serializeAttachment('x'.repeat(16000));
  const id = String(h.obj.ctx.id);
  assert.match(id, /^[0-9a-f]{64}$/);
  h.hibernate();
  assert.equal(String(h.obj.ctx.id), id);
  assert.equal(a.readyState, WebSocket.OPEN);
});
