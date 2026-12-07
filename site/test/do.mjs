// A Durable Object run in node, for the match and queue servers' tests: its state (KV storage, the alarm, the WebSocket
// hibernation API), WebSocket pairs whose client end the test holds, and a clock the test moves. Signatures and limits as
// Cloudflare's docs give them (durable-objects/api/state, /api/alarms, /api/legacy-kv-storage-api, best-practices/websockets), 2026-12.
// Write a DO as a plain class with constructor(ctx, env) that keeps ctx itself: `extends DurableObject` imports
// 'cloudflare:workers', which node cannot load, and every site test imports worker.js, which exports the DOs.
// shortcut: not modelled: SQL storage, transactions, deleteAll, get/put options (allowConcurrency, noCache), list's
// start-with-startAfter error, webSocketError, a socket left CLOSING that the client later drops, ctx.abort, RPC,
// output gates (a write is kept even when the handler then throws), and close reasons past 123 bytes. Events run one at a time per object, which is stricter than
// input gates (they open on an await that is not storage, such as a fetch): add what a server comes to use, and test
// interleavings on Cloudflare (wrangler dev) when they matter.
import { serialize } from 'node:v8';

const OPEN = 1, CLOSING = 2, CLOSED = 3, RESERVED = [1004, 1005, 1006, 1015];
// Node has no WebSocketPair and no 101 Response: what the DO's fetch makes for an upgrade. Each test file is its own process.
class Socket {
  readyState = OPEN; got = []; closeCode = null; closeReason = null; #attachment = null;
  answers = true; // the client end: false = an app gone with no close (its network died), which never answers a close frame
  // The client end sends to the DO's webSocketMessage; the DO's end sends to the client's got.
  send(m) {
    if (typeof m !== 'string' && !(m instanceof ArrayBuffer) && !ArrayBuffer.isView(m)) throw TypeError('send takes a string, an ArrayBuffer or a view of one');
    if (this.readyState !== OPEN) throw Error('send on a closed WebSocket');
    return this.peer.owner ? this.peer.owner.message(this.peer, m) : void this.peer.got.push(m);
  }
  // The runtime answers a close frame itself (compatibility date 2026-04-07 on): both ends close, and the DO hears of it.
  // The DO's own close is answered by the app (the same code): its end is CLOSING, still listed, until that close comes
  // in, as a later event, and webSocketClose hears it (durable-objects/api/state getWebSockets).
  close(code = 1000, reason = '') {
    if (code < 1000 || code > 4999 || RESERVED.includes(code)) throw new DOMException(`close code ${code} is reserved`, 'InvalidAccessError');
    return this.#end(code, reason, true);
  }
  // The client end's network goes: the DO hears 1006, not clean.
  drop() { return this.#end(1006, '', false); }
  #end(code, reason, clean) {
    if (this.readyState !== OPEN) return; // a second close does nothing
    const client = this.peer.owner ? this : this.peer;
    client.closeCode = code; client.closeReason = reason;
    if (this.owner) { this.readyState = CLOSING; this.peer.readyState = CLOSED; if (this.peer.answers) this.owner.closed(this, code, reason, true); return; } // nothing to wait on: it comes after the event that closed
    this.readyState = this.peer.readyState = CLOSED;
    return this.peer.owner?.closed(this.peer, code, reason, clean);
  }
  accept() {} // a Worker's own end, not a DO's (acceptWebSocket): it may send once accepted
  serializeAttachment(v) {
    if (serialize(v).length > 16384) throw Error('serializeAttachment: the value is past 16384 bytes');
    this.#attachment = structuredClone(v);
  }
  deserializeAttachment() { return structuredClone(this.#attachment); }
}
// An auto-response: a message that is exactly request is answered with response by the runtime, and the DO never wakes.
globalThis.WebSocketRequestResponsePair = class { constructor(request, response) { this.request = request; this.response = response; } };
globalThis.WebSocketPair = class { constructor() { const c = new Socket(), s = new Socket(); c.peer = s; s.peer = c; this[0] = c; this[1] = s; } };
globalThis.Response = class extends Response {
  constructor(body, init) {
    super(body, init?.status === 101 ? { ...init, status: 200 } : init);
    if (init?.status === 101) Object.defineProperty(this, 'status', { value: 101 });
    this.webSocket = init?.webSocket ?? null;
  }
};

// The KV storage API: a value is stored and read as a structured clone. list() sorts by UTF-16 code units, which matches the
// runtime's UTF-8 byte order for any key without characters past U+FFFF.
function kv(hasAlarm) {
  const data = new Map(), copy = k => structuredClone(data.get(k));
  let alarm = null, retry = 0, run = null; // run = the alarm running: set = it called setAlarm or deleteAlarm
  const storage = {
    get: async k => (Array.isArray(k) ? new Map(k.filter(x => data.has(x)).map(x => [x, copy(x)])) : copy(k)),
    put: async (k, v) => { for (const [x, y] of typeof k === 'string' ? [[k, v]] : Object.entries(k)) data.set(x, structuredClone(y)); },
    delete: async k => (Array.isArray(k) ? k.filter(x => data.delete(x)).length : data.delete(k)),
    list: async ({ prefix = '', start, startAfter, end, reverse = false, limit = Infinity } = {}) => {
      const keys = [...data.keys()].filter(k => k.startsWith(prefix) && !(k < start) && !(k <= startAfter) && !(k >= end)).sort();
      return new Map((reverse ? keys.reverse() : keys).slice(0, limit).map(k => [k, copy(k)]));
    },
    getAlarm: async () => alarm,
    setAlarm: async at => {
      if (!hasAlarm()) throw Error('Your Durable Object class must have an alarm() handler in order to call setAlarm()');
      alarm = +at; retry = 0; if (run) run.set = true;
    },
    deleteAlarm: async () => { alarm = null; if (run) run.set = true; },
  };
  return {
    storage,
    due: now => (alarm !== null && alarm <= now ? alarm : null),
    take: () => { alarm = null; run = { set: false }; return { retryCount: retry, isRetry: retry > 0 }; }, // getAlarm() is null while it runs
    ran: () => { run = null; },
    // Retried 2 s on, doubling, 6 times; not when the run set the alarm (only the latest setAlarm is retried, and that one
    // stands) or deleted it (Cloudflare: it may stop the retries; here it always does).
    failed: now => { const set = run.set; run = null; if (set) retry = 0; else if (retry < 6) alarm = now + 2000 * 2 ** retry++; else retry = 0; },
  };
}

// durable(t, Class, env): the DO built as the runtime builds it, new Class(ctx, env). t = the node:test context, whose
// mock of Date (Date.now and new Date()) ends with the test. connect(path) upgrades through the DO's fetch and gives the
// client end; advance(ms) moves the clock, firing the alarm at its time and retrying it when it throws (each error is
// kept in alarmErrors) unless that run set or deleted the alarm; hibernate() drops the instance, as eviction does.
export const durable = (t, Class, env = {}) => namespace(t, Class, env).get('d0'.repeat(32));
// namespace(t, Class, env): a class's Durable Objects by name on one clock, as a namespace binding reaches them (one
// object a name, each with its own storage, alarm, sockets and one-at-a-time events). get(name) gives its harness, as
// durable() does; advance(ms), on the namespace or any of its objects, fires every object's alarms in time order.
export function namespace(t, Class, env = {}) {
  let now = 1_700_000_000_000;
  t.mock.timers.enable({ apis: ['Date'], now });
  const setNow = v => { now = v; t.mock.timers.setTime(v); }, objects = new Map();
  const ns = {
    get: name => objects.get(name) ?? objects.set(name, object(name)).get(name),
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        let next = null;
        for (const o of objects.values()) { const at = o.due(end); if (at !== null && (!next || at < next.at)) next = { o, at }; }
        if (!next) break;
        setNow(Math.max(now, next.at));
        await next.o.fire();
      }
      setNow(end);
    },
  };
  function object(name) {
    let queue = Promise.resolve();
    // One event at a time: a message, a close or an alarm waits for the one before to finish.
    const serial = f => { const p = queue.then(f); queue = p.catch(() => {}); return p; };
    // Until no event is left: a close the DO made is answered after the event that made it.
    const idle = async () => { for (let q; q !== queue;) await (q = queue); };
    const { storage, due, take, ran, failed } = kv(() => typeof Class.prototype.alarm === 'function');
    const sockets = [], tagsOf = new WeakMap(), closing = new WeakSet();
    let auto = null; const answered = new WeakMap(); // each socket's last auto-response
    const owner = {
      message: (ws, m) => (auto && m === auto.request ? void (answered.set(ws, new Date()), ws.peer.got.push(auto.response)) : serial(() => h.obj.webSocketMessage(ws, m)).finally(idle)),
      // The closing socket stays listed, closed, until its own webSocketClose returns.
      closed: (ws, code, reason, clean) => { closing.add(ws); return serial(() => { ws.readyState = CLOSED; return h.obj.webSocketClose?.(ws, code, reason, clean); }).finally(() => closing.delete(ws)).finally(idle); },
    };
    const ctx = {
      id: { toString: () => name, equals: o => String(o) === name },
      storage,
      acceptWebSocket: (ws, tags = []) => {
        if (tags.length > 10 || tags.some(x => typeof x !== 'string' || x.length > 256)) throw Error('acceptWebSocket: at most 10 tags of 256 characters');
        ws.owner = owner; tagsOf.set(ws, [...tags]); sockets.push(ws);
      },
      getWebSockets: tag => sockets.filter(ws => (ws.readyState !== CLOSED || closing.has(ws)) && (tag === undefined || tagsOf.get(ws).includes(tag))),
      getTags: ws => { if (!tagsOf.has(ws)) throw Error('getTags: not a WebSocket this object accepted'); return [...tagsOf.get(ws)]; },
      // f starts now, and every later event waits for it.
      blockConcurrencyWhile: f => { const p = (async () => f())(); queue = queue.then(() => p).catch(() => {}); return p; },
      waitUntil: () => {}, // no effect in a DO, as on Cloudflare
      setWebSocketAutoResponse: pair => { auto = pair ?? null; },
      getWebSocketAutoResponseTimestamp: ws => answered.get(ws) ?? null,
    };
    const h = {
      obj: new Class(ctx, env), storage, alarmErrors: [], due, advance: ns.advance,
      async connect(path = '/') {
        const r = await h.obj.fetch(new Request(`https://do.test${path}`, { headers: { upgrade: 'websocket' } }));
        if (r.status !== 101) throw Error(`the DO answered ${r.status}, not an upgrade`);
        return r.webSocket;
      },
      async fire() {
        const info = take();
        await serial(() => h.obj.alarm(info)).then(ran, e => { h.alarmErrors.push(e); failed(now); });
        await idle();
      },
      hibernate() { h.obj = new Class(ctx, env); },
    };
    return h;
  }
  return ns;
}
