// The cost guard (#260): the daily cron (worker.js scheduled) projects the month's Cloudflare bill from the usage so far,
// emails an alert from ALERT dollars and pauses the quick and ranked queues above PAUSE, while friend games play on. Over
// the real schema on node:sqlite (test/d1.mjs), with the queue and match servers as fake Durable Objects (test/do.mjs)
// and Cloudflare's GraphQL API as a stubbed fetch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import worker, { Match, project, Queue } from '../worker.js';
import { d1 } from './d1.mjs';
import { GOLDEN, PROTOCOL, TERMS } from '../../src/online/protocol.ts';

const at = iso => Date.parse(iso);

test('the projection scales the month so far to the whole month and prices what is past the Workers Paid inclusions', () => {
  // 15 of December's 31 days: 15 M requests is 31 M for the month, 21 M past the 10 M included, at $0.30 a million.
  assert.equal(project({ requests: 15e6 }, at('2026-12-16T00:00:00Z')).toFixed(2), '11.30');
  // Nothing past the inclusions: the $5 base alone.
  assert.equal(project({ requests: 1e6, cpuMs: 1e6, rowsRead: 1e9 }, at('2026-12-16T00:00:00Z')), 5);
});

test('a run in the first hours of a month (fired by hand) scales up as if it had a whole day\'s usage, not an hour\'s times 744', () => {
  // An hour of a quiet day, 1 M requests, at 01:00 on the 1st: as a whole day's, 31 M for the month ($11.30), not 744 M.
  assert.equal(project({ requests: 1e6 }, at('2027-01-01T01:00:00Z')).toFixed(2), '11.30');
  assert.equal(project({ requests: 1e3 }, at('2027-01-01T00:05:00Z')), 5);
});

test('the cron of the 1st prices the whole month just ended, not an empty new one', () => {
  assert.equal(project({ requests: 31e6 }, at('2027-01-01T00:00:00Z')).toFixed(2), '11.30');
});

test('billable usage is rounded up to the next million units, as Cloudflare bills it', () => {
  // 10 of November's 30 days: 200,000 GB-s of Durable Object duration is 600,000, 200,000 past the 400,000 included: a million at $12.50.
  assert.equal(project({ doGbs: 200e3 }, at('2026-11-11T00:00:00Z')), 17.5);
});

const open = () => ({ limit: async () => ({ success: true }) });
const A = 'A'.repeat(26), B = 'B'.repeat(26);
const call = async (env, path, body) => (await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env)).json();
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const say = (ws, m) => ws.send(JSON.stringify(m));
const msgs = ws => ws.got.filter(s => s !== 'pong').map(s => JSON.parse(s)).filter(m => m.t !== 'clock');
// GraphQL's answer for this usage, one group a dataset (no dimensions asked). messages = Durable Object requests as the
// analytics count them, every WebSocket message one.
const answer = (u = {}) => ({ data: { viewer: { accounts: [{ w: [{ sum: { requests: u.requests ?? 0, cpuTimeUs: 0 } }], o: [{ sum: { requests: u.messages ?? 0 } }],
  p: [{ sum: { duration: 0, rowsRead: 0, rowsWritten: 0 } }], d: [{ sum: { rowsRead: 0, rowsWritten: 0 } }] }] } } });
// Mid-December: 50 M requests projects to $33.20, 25 M to $17.60, 1 M to the $5 base.
const MID = Date.parse('2026-12-16T00:00:00Z'), OVER = { requests: 50e6 }, ALERTED = { requests: 25e6 }, LOW = { requests: 1e6 };
// Alice and Bob are friends who took the terms; the quick and ranked queues are Durable Objects by name. usage = the
// month's so far, which Cloudflare's GraphQL API answers a share of for each span asked, by its length (an Error: it
// fails); mail = the alerts sent.
async function setup(t, usage = LOW) {
  const DB = d1(), mail = [], env = { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open(), RC_SECRET: 'off', CF_API_TOKEN: 'tok', CF_ACCOUNT: 'acct', FLAG_RULE: '{}', EMAIL: { send: async m => { mail.push(m); } } };
  for (const id of [A, B]) await call(env, '/api/profile', { id, terms: TERMS, band: 'adult' });
  await call(env, '/api/friend', { id: A, add: (await call(env, '/api/profile', { id: B })).code });
  const queues = {};
  for (const n of ['quick8', 'ranked8', 'ranked9']) { t.mock.timers.reset(); queues[n] = durable(t, Queue, env); }
  env.QUEUE = { idFromName: n => n, get: n => ({ fetch: req => queues[n].obj.fetch(req) }) };
  const graphql = [];
  let now;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    graphql.push({ url: String(url), init });
    if (usage instanceof Error) throw usage;
    const v = JSON.parse(init.body).variables, share = (Date.parse(v.to) - Date.parse(v.from)) / (now - Date.parse(`${v.d0.slice(0, 7)}-01T00:00:00Z`));
    return Response.json(answer(Object.fromEntries(Object.entries(usage).map(([k, x]) => [k, x * share]))));
  });
  const cron = (time = MID, u) => { if (u) usage = u; now = time; return worker.scheduled({ cron: '0 0 * * *', scheduledTime: time }, env, {}); };
  const join = async (id, q = '') => { const w = (await worker.fetch(new Request(`https://runout.win/api/queue${q}`, { headers: { upgrade: 'websocket' } }), env)).webSocket; await say(w, hello(id)); return w; };
  return { env, DB, mail, graphql, cron, join };
}

test('projected past $25 the cron pauses every queue: a search is refused with a clear sentence, for good', async t => {
  const s = await setup(t, OVER);
  await s.cron();
  for (const q of ['', '?q=ranked', '?q=ranked9']) {
    const w = await s.join(A, q), [m] = msgs(w);
    assert.equal(m?.error, 'paused');
    assert.match(m.message, /paused/); assert.match(m.message, /[Ff]riend/);
    assert.equal(w.closeCode, 4400, 'the app does not try again every 3 s');
  }
});

test('back at or under $25 (a new month, say) the queues take players again', async t => {
  const s = await setup(t, OVER);
  await s.cron();
  await s.cron(Date.parse('2027-01-02T00:00:00Z'), LOW);
  const w = await s.join(A);
  assert.deepEqual(msgs(w), [], 'waiting for a player');
  assert.equal(w.readyState, 1);
});

test('while the queues are paused a friend invite is made, taken and played', async t => {
  const s = await setup(t, OVER);
  await s.cron();
  const bob = await call(s.env, '/api/profile', { id: B }), { match } = await call(s.env, '/api/invite', { id: A, to: bob.pid, game: 8, race: 1, callAll: true });
  assert.deepEqual(await call(s.env, '/api/invite', { id: B, accept: match }), { match });
  t.mock.timers.reset(); const h = durable(t, Match, s.env);
  s.env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const sock = async id => { const w = (await worker.fetch(new Request(`https://runout.win/api/match?m=${match}`, { headers: { upgrade: 'websocket' } }), s.env)).webSocket; await say(w, hello(id)); return w; };
  const a = await sock(A), b = await sock(B);
  assert.deepEqual([a, b].map(w => msgs(w).map(m => m.t)), [['sync'], ['sync']]);
  await say(a, { t: 'shot', turn: 0, shot: { ang: 0, speed: 8, a: 0, b: 0 } });
  assert.equal(msgs(b).at(-1).t, 'turn', 'the break is played');
});

test('past $15 one email goes to support, once a month for each line crossed; the projection is kept a row a day', async t => {
  const s = await setup(t, ALERTED), DAY = 864e5;
  await s.cron();
  await s.cron(); // the same day's cron again (a retry)
  assert.equal(s.mail.length, 1);
  assert.deepEqual(msgs(await s.join(A)), [], 'an alert alone pauses nothing');
  assert.equal(s.mail[0].to, 'support@runout.win');
  assert.match(s.mail[0].subject, /\$17\.60/);
  await s.cron(MID + DAY);
  assert.equal(s.mail.length, 1, 'not again the next day');
  await s.cron(MID + 2 * DAY, OVER);
  assert.equal(s.mail.length, 2, 'the pause line is its own alert');
  assert.match(s.mail[1].text, /paused/);
  await s.cron(MID + 3 * DAY);
  assert.equal(s.mail.length, 2);
  await s.cron(Date.parse('2027-01-11T00:00:00Z'), { requests: 15e6 }); // 15 M in 10 days of January: $16.10
  assert.equal(s.mail.length, 3, 'a new month alerts again');
  assert.deepEqual(s.DB.db.prepare('SELECT day, round(usd, 2) AS usd, alerted FROM costs ORDER BY day').all().map(r => ({ ...r })), [
    { day: '2026-12-15', usd: 17.6, alerted: 15 }, { day: '2026-12-16', usd: 16.7, alerted: 0 }, { day: '2026-12-17', usd: 29.6, alerted: 25 },
    { day: '2026-12-18', usd: 28.1, alerted: 0 }, { day: '2027-01-10', usd: 16.1, alerted: 15 }]);
});

test('ALERT_TO sends the alert elsewhere; a failed send is tried again the next day', async t => {
  const s = await setup(t, ALERTED);
  s.env.ALERT_TO = 'jack@example.com';
  const send = s.env.EMAIL.send; s.env.EMAIL.send = async () => { throw Error('E_SENDER_DOMAIN_NOT_AVAILABLE'); };
  await s.cron();
  s.env.EMAIL.send = send;
  await s.cron(MID + 864e5);
  assert.deepEqual(s.mail.map(m => m.to), ['jack@example.com']);
});

test('Durable Object requests are billed at one for every 20 WebSocket messages the analytics count', async t => {
  // 200 M messages in 15 days of December: 10 M requests, 20.7 M for the month, 20 M billable past the 1 M included at $0.15.
  const s = await setup(t, { messages: 200e6 });
  await s.cron();
  assert.equal(s.DB.db.prepare('SELECT round(usd, 2) AS usd FROM costs').get().usd, 8);
});

test('the GraphQL call carries the token and the account, for the month so far', async t => {
  const s = await setup(t);
  await s.cron();
  const [{ url, init }] = s.graphql, body = JSON.parse(init.body);
  assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
  assert.equal(init.headers.authorization, 'Bearer tok');
  assert.deepEqual(body.variables, { a: 'acct', from: '2026-12-01T00:00:00.000Z', to: '2026-12-16T00:00:00.000Z', d0: '2026-12-01', d1: '2026-12-15' });
});

test('no usage (the API down, or the token unset): the run fails, so it is seen; the queues keep their last state and the rest of the cron still runs', async t => {
  const s = await setup(t, OVER);
  await s.cron();
  s.DB.db.prepare("INSERT INTO ratings (pid, game, r, rd, vol, pts, season) VALUES ('P', 8, 1600, 80, 0.06, 1600, 0)").run(); // a season before this one
  await assert.rejects(s.cron(MID + 864e5, Error('network down')), /network down/);
  delete s.env.CF_API_TOKEN;
  await assert.rejects(s.cron(MID + 2 * 864e5), /CF_API_TOKEN/);
  assert.equal(msgs(await s.join(A))[0]?.error, 'paused');
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) AS n FROM costs').get().n, 1, 'only the day that had usage');
  assert.equal(s.DB.db.prepare("SELECT season FROM ratings WHERE pid = 'P'").get().season, 1, 'the season rolled over all the same');
});

test('the pause comes first: a failed write of the day\'s projection still pauses the queues, and fails the run', async t => {
  const s = await setup(t, OVER);
  s.DB.db.exec('DROP TABLE costs');
  await assert.rejects(s.cron());
  assert.equal(msgs(await s.join(A))[0]?.error, 'paused');
});

test('the pause comes first: a failed alert still pauses the queues', async t => {
  const s = await setup(t, OVER);
  s.env.EMAIL.send = async () => { throw Error('E_SENDER_DOMAIN_NOT_AVAILABLE'); };
  await s.cron();
  assert.equal(msgs(await s.join(A))[0]?.error, 'paused');
});

test('each time the queues go from taking players to paused an email says so, twice in a month too', async t => {
  const s = await setup(t, OVER), DAY = 864e5;
  await s.cron(); // $33.20: paused
  await s.cron(MID + DAY, ALERTED); // $16.70: taking players again
  assert.deepEqual(msgs(await s.join(A)), []);
  await s.cron(MID + 2 * DAY, OVER); // $29.60: paused again
  await s.cron(MID + 3 * DAY, OVER); // still paused: nothing new to say
  assert.equal(s.mail.length, 2);
  for (const m of s.mail) assert.match(m.text, /paused now/);
});

test('the cron of the 1st keeps the month just ended but does not pause the new one, whose inclusions start again', async t => {
  const s = await setup(t, OVER);
  await s.cron(Date.parse('2026-12-31T00:00:00Z'), { requests: 100e6 }); // $33.20: paused
  await s.cron(Date.parse('2027-01-01T00:00:00Z'), { requests: 100e6 }); // all of December: $32
  assert.deepEqual(msgs(await s.join(A)), [], 'taking players on the 1st');
  assert.deepEqual({ ...s.DB.db.prepare("SELECT round(usd, 2) AS usd FROM costs WHERE day = '2026-12-31'").get() }, { usd: 32 });
  assert.equal(s.mail.length, 1, 'December was told already');
});

test('the month is asked in two spans, as GraphQL answers up to 30 days a query and a month can have 31', async t => {
  const s = await setup(t, { requests: 31e6 });
  await s.cron(Date.parse('2027-01-01T00:00:00Z'));
  assert.deepEqual(s.graphql.map(g => JSON.parse(g.init.body).variables), [
    { a: 'acct', from: '2026-12-01T00:00:00.000Z', to: '2026-12-17T00:00:00.000Z', d0: '2026-12-01', d1: '2026-12-16' },
    { a: 'acct', from: '2026-12-17T00:00:00.000Z', to: '2027-01-01T00:00:00.000Z', d0: '2026-12-17', d1: '2026-12-31' }]);
  // 16 M requests and 15 M: 31 M, 21 M past the inclusion at $0.30 a million.
  assert.equal(s.DB.db.prepare('SELECT round(usd, 2) AS usd FROM costs').get().usd, 11.3);
});

test('with no FLAG_RULE secret the cron says so loudly: the flag rule is then the public defaults', async t => {
  const s = await setup(t);
  delete s.env.FLAG_RULE;
  const said = t.mock.method(console, 'error', () => {});
  await s.cron();
  assert.ok(said.mock.calls.some(c => /FLAG_RULE/.test(c.arguments.join(' '))));
});

test('the daily cron drops the rated pairs of days before yesterday: only today\'s and a result written late for yesterday read them', async t => {
  const s = await setup(t);
  for (const day of ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16']) s.DB.db.prepare("INSERT INTO rated (a, b, game, day, code) VALUES ('A', 'B', 8, ?, 'C')").run(day);
  await s.cron();
  assert.deepEqual(s.DB.db.prepare('SELECT day FROM rated ORDER BY day').all().map(r => r.day), ['2026-12-15', '2026-12-16']);
});
