// Run: npm test. The client's side of a live match (match.ts), fed the shared protocol fixtures as the server sends them.
import assert from 'node:assert';
import test from 'node:test';
import { asking, next, start, step } from './match.ts';
import { LIVE, NINE, valid } from './fixtures.ts';
import { begin, play, stateHash } from './replay.ts';
import { SAY_MS } from './protocol.ts';

const hello = valid.find(m => m.id);
// The server's hash after every step of a match, worked out as the server works it out.
const hashes = ({ setup, log }) => { let t = begin(setup); return log.map(s => (t = play(setup, t, s), stateHash(t.B, t.s))); };
const after = (setup, log) => { let t = begin(setup); for (const s of log) t = play(setup, t, s); return stateHash(t.B, t.s); };
const PIDS = ['HHHHHHHHHHHH', 'GGGGGGGGGGGG'];
const sync = (match, seat = 0, log = match.log, hash = after(match.setup, log), chat = 'free') => ({ t: 'sync', seat, names: ['Host', 'Guest'], pids: PIDS, chat, ...match.setup, log, hash });
const turn = (k, stateHash) => ({ t: 'turn', turn: k, stateHash, nextPlayer: 0, fouls: [0, 0] });
// Feed messages in order: the last state and every message sent.
const feed = (n, ...msgs) => msgs.reduce((o, m) => { const r = step(o.net, m); return { net: r.net, send: [...o.send, ...r.send] }; }, { net: n, send: [] });
const H = hashes(LIVE);

test('before the sync nothing plays: the opponent has not joined', () => {
  const { net, send } = feed(start(hello), { t: 'mine', step: LIVE.log[0] }, LIVE.log[1], turn(0, H[0]));
  assert.deepStrictEqual([net.seat, net.steps, send], [-1, [], []]);
});

test('a sync lays the official table: the setup, the seat, every step so far', () => {
  const { net, send } = feed(start(hello), sync(LIVE, 1));
  assert.deepStrictEqual([net.seat, net.names, net.setup, net.shown, net.reset, send], [1, ['Host', 'Guest'], LIVE.setup, 4, 1, []]);
  assert.strictEqual(stateHash(net.official.B, net.official.s), H[3]);
  assert.strictEqual(next(net), undefined, 'nothing left to play');
});

test('the player\'s own step goes out numbered, and the server\'s matching ruling changes nothing on the screen', () => {
  let { net } = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 3)));
  const { turn: _, ...mine } = LIVE.log[3];
  const r = step(net, { t: 'mine', step: mine });
  assert.deepStrictEqual(r.send, [LIVE.log[3]]);
  ({ net } = feed(r.net, { t: 'shown', turn: 3, hash: H[3] }, turn(3, H[3])));
  assert.deepStrictEqual([net.shown, net.reset, net.official.n], [4, 1, 4]);
});

test('while the socket is down the player\'s own step is not taken; the sync on reconnect takes steps again', () => {
  const { turn: _, ...mine } = LIVE.log[3];
  let { net, send } = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 3)), { t: 'closed', code: 1006 }, { t: 'mine', step: mine });
  assert.deepStrictEqual([net.up, net.steps.length, send], [false, 3, []]);
  ({ net, send } = feed(net, sync(LIVE, 0, LIVE.log.slice(0, 3)), { t: 'mine', step: mine }));
  assert.deepStrictEqual([net.up, send], [true, [LIVE.log[3]]]);
});

test('the opponent\'s forwarded step is played next; a stale one is dropped and one past a gap asks for the match again', () => {
  const { net } = feed(start(hello), sync(LIVE, 1, LIVE.log.slice(0, 2)), LIVE.log[2]);
  assert.deepStrictEqual(next(net), LIVE.log[2]);
  assert.deepStrictEqual(feed(net, LIVE.log[0]).net, net, 'a step already known');
  assert.deepStrictEqual(feed(net, { ...LIVE.log[3], turn: 4 }).send, [hello], 'step 3 was missed');
  const after = feed(net, { t: 'shown', turn: 2, hash: H[2] }, turn(2, H[2])).net;
  assert.deepStrictEqual([after.shown, after.reset, next(after)], [3, 1, undefined]);
  assert.deepStrictEqual(feed(net, { t: 'shown', turn: 1, hash: H[1] }).net, net, 'a report from a table laid over since');
});

test('a tampered table on the screen is put right: the official table is laid, before or after the server rules', () => {
  const base = feed(start(hello), sync(LIVE, 1, LIVE.log.slice(0, 2)), LIVE.log[2]).net, bad = '0000000000000000';
  for (const order of [[{ t: 'shown', turn: 2, hash: bad }, turn(2, H[2])], [turn(2, H[2]), { t: 'shown', turn: 2, hash: bad }]]) {
    const { net, send } = feed(base, ...order);
    assert.deepStrictEqual([net.reset, net.shown, send], [2, 3, []], JSON.stringify(order));
    assert.strictEqual(stateHash(net.official.B, net.official.s), H[2]);
  }
});

test('an official table that is not the server\'s asks for the whole match, and the sync puts it right', () => {
  const base = feed(start(hello), sync(LIVE, 1, LIVE.log.slice(0, 2)), LIVE.log[2]).net;
  assert.deepStrictEqual(feed(base, turn(2, 'ffffffffffffffff')).send, [hello], 'another hash');
  assert.deepStrictEqual(feed(base, turn(3, H[3])).send, [hello], 'a ruling past the steps known');
  assert.deepStrictEqual(feed(base, LIVE.log[3], turn(3, H[3])).send, [hello], 'the ruling of step 3 before that of step 2');
  assert.deepStrictEqual(feed(feed(base, turn(2, H[2])).net, turn(2, H[2])).send, [], 'a ruling seen twice');
  const forged = feed(start(hello), sync(LIVE, 1, LIVE.log.slice(0, 3)), { ...LIVE.log[3], at: [0.01, 0.01] }); // no ball may lie there
  assert.deepStrictEqual(feed(forged.net, turn(3, H[3])).send, [hello]);
  // Reconnect: the server's sync replaces whatever this client had.
  const { net } = feed(base, turn(2, 'ffffffffffffffff'), sync(LIVE, 1));
  assert.deepStrictEqual([net.steps, net.shown, net.reset], [LIVE.log, 4, 2]);
});

test('a frame won and the next rack: the ruling of the next break matches', () => {
  const brk = { t: 'shot', turn: 1, shot: { ang: 0, speed: 12, a: 0, b: 0 } };
  const { net, send } = feed(start(hello), sync(NINE, 1), brk, turn(1, hashes({ ...NINE, log: [...NINE.log, brk] })[1]));
  assert.deepStrictEqual([send, net.official.n, net.official.s.breaker], [[], 2, 1]);
});

test('an error from the server is said; a sync that cannot be played says to update', () => {
  const { net } = feed(start(hello), valid.find(m => m.t === 'error'));
  assert.match(net.say, /out of date/);
  assert.strictEqual(feed(net, sync(LIVE)).net.say, '', 'the sync clears it');
  const bad = feed(start(hello), sync(LIVE, 0, [...LIVE.log, { t: 'pick', turn: 4, i: 0 }], '0'.repeat(16))).net; // no choice to pick there
  assert.deepStrictEqual([bad.seat, bad.say.includes('Update')], [-1, true]);
});

test('a sync whose table this client cannot reach says to update, and takes no more steps', () => {
  const other = sync(LIVE, 0, LIVE.log, '0'.repeat(16)); // what a client whose engine moves the balls otherwise sees
  const first = feed(start(hello), other).net;
  assert.deepStrictEqual([first.seat, first.say.includes('Update')], [-1, true]);
  const { turn: _, ...mine } = LIVE.log[3];
  const { net, send } = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 3)), other, { t: 'mine', step: mine });
  assert.deepStrictEqual([net.say.includes('Update'), net.up, send], [true, false, []]);
});

test('a close with 4400 is a refusal for good: the app does not open the socket again, also not back in front', () => {
  const { net } = feed(start(hello), valid.find(m => m.t === 'error'), { t: 'closed', code: 4400 });
  assert.deepStrictEqual([net.stop, net.up], [true, false]);
  assert.strictEqual(feed(start(hello), { t: 'closed', code: 1011 }).net.stop, false, 'the server could not answer: try again');
});

test('a socket that opens again clears the last error: the waiting card does not keep it until the friend joins', () => {
  const down = { t: 'error', error: 'down', message: 'The match server could not answer. Trying again…' };
  const { net } = feed(start(hello), down, { t: 'closed', code: 1011 }, { t: 'open' });
  assert.deepStrictEqual([net.say, net.seat], ['', -1]);
});

test('the waiting host asks again for the match; a client told to update does not, so it does not replay it every 15 s', () => {
  assert.strictEqual(asking(start(hello)), true);
  assert.strictEqual(asking(feed(start(hello), sync(LIVE)).net), false, 'in the match');
  assert.strictEqual(asking(feed(start(hello), sync(LIVE, 0, LIVE.log, '0'.repeat(16))).net), false, 'told to update');
});

// Chat (#252): the opponent's lines, the player's own, and the local mute.
test('a sync says who the players are and what the match may send', () => {
  const { net } = feed(start(hello), sync(LIVE, 1, LIVE.log, undefined, 'preset'));
  assert.deepStrictEqual([net.pids, net.chat], [PIDS, 'preset']);
});
test('the opponent\'s last line is kept; typed text in a preset match is dropped', () => {
  const said = k => ({ t: 'said', seat: 1, preset: k }), { net } = feed(start(hello), sync(LIVE), said(0), said(1), { t: 'said', seat: 1, text: 'gg' });
  assert.deepStrictEqual(net.heard, { t: 'said', seat: 1, text: 'gg' });
  assert.deepStrictEqual(feed(start(hello), sync(LIVE, 0, LIVE.log, undefined, 'preset'), said(1), { t: 'said', seat: 1, text: 'gg' }).net.heard, said(1));
});
test('a player muted by reports (chat muted) still hears typed lines, and types none', () => {
  const { net, send } = feed(start(hello), sync(LIVE, 0, LIVE.log, undefined, 'muted'), { t: 'said', seat: 1, text: 'gg' }, { t: 'say', text: 'Nice one', at: T });
  assert.deepStrictEqual([net.heard, send], [{ t: 'said', seat: 1, text: 'gg' }, []]);
});
test('muting the opponent clears and drops their lines until unmuted', () => {
  const said = { t: 'said', seat: 1, preset: 0 }, { net } = feed(start(hello), sync(LIVE), said, { t: 'mute' }, said);
  assert.deepStrictEqual([net.muted, net.heard], [true, null]);
  assert.deepStrictEqual(feed(net, { t: 'mute' }, said).net.heard, said);
});
const T = 10_000; // a time a line is sent at, in ms
test('the player\'s preset goes out while the socket is up; before the sync or while it is down it stays here, and says so', () => {
  const line = { t: 'say', preset: 2, at: T }, sent = { t: 'say', preset: 2 };
  assert.deepStrictEqual(feed(start(hello), sync(LIVE), line).send, [sent]);
  for (const r of [feed(start(hello), line), feed(start(hello), sync(LIVE), { t: 'closed', code: 1006 }, line)]) assert.deepStrictEqual([r.send, r.net.note], [[], 'Reconnecting. Not sent.']);
  assert.strictEqual(feed(start(hello), line, sync(LIVE)).net.note, '', 'a sync clears it');
});
test('one line every SAY_MS: a sooner one stays here, says so, and does not push the next one back', () => {
  const at = k => ({ t: 'say', preset: 0, at: T + k }), r = feed(start(hello), sync(LIVE), at(0), at(SAY_MS - 1));
  assert.deepStrictEqual([r.send.length, r.net.note], [1, 'Wait a moment before the next message.']);
  assert.deepStrictEqual(feed(r.net, at(SAY_MS)).send, [{ t: 'say', preset: 0 }]);
  assert.deepStrictEqual(feed(r.net, { t: 'hush' }).net.note, '', 'the chat card closing clears it');
});
test('typed text goes out trimmed in a free match only; one the filter refuses stays here with its reason', () => {
  assert.deepStrictEqual(feed(start(hello), sync(LIVE), { t: 'say', text: ' Nice one ', at: T }).send, [{ t: 'say', text: 'Nice one' }]);
  assert.deepStrictEqual(feed(start(hello), sync(LIVE, 0, LIVE.log, undefined, 'preset'), { t: 'say', text: 'Nice one', at: T }).send, []);
  const { net, send } = feed(start(hello), sync(LIVE), { t: 'say', text: 'fuck you', at: T });
  assert.deepStrictEqual([send, net.note], [[], 'Say it another way.']);
});
test('the server refusing a line is a note for the chat sheet, not the match\'s error; the next line sent clears it', () => {
  const slow = { t: 'error', error: 'slow', message: 'Wait a moment before the next message.' };
  for (const error of ['slow', 'chat', 'muted', 'words']) {
    const { net } = feed(start(hello), sync(LIVE), { ...slow, error });
    assert.deepStrictEqual([net.note, net.say], [slow.message, ''], error);
  }
  assert.strictEqual(feed(start(hello), sync(LIVE), slow, { t: 'say', preset: 0, at: T }).net.note, '');
});
