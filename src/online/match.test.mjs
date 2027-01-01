// Run: npm test. The client's side of a live match (match.ts), fed the shared protocol fixtures as the server sends them.
import assert from 'node:assert';
import test from 'node:test';
import { asking, foePts, glide, next, start, step } from './match.ts';
import { LIVE, NINE, valid } from './fixtures.ts';
import { begin, play, stateHash } from './replay.ts';
import { SAY_MS, TURN_MS } from './protocol.ts';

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

test('the player\'s own step on a socket already dead goes again after the sync, and the table stands; not one refused, timed out or too late', () => {
  const { turn: _, ...mine } = LIVE.log[3], log = LIVE.log.slice(0, 3), back = (m, ...first) => feed(feed(start(hello), sync(LIVE, 0, log), { t: 'mine', step: mine }, { t: 'shown', turn: 3, hash: H[3] }, ...first).net, m), lost = { t: 'closed', code: 1006 };
  const { net, send } = back(sync(LIVE, 0, log), lost);
  assert.deepStrictEqual([send, net.steps, net.shown, net.reset, net.official.n], [[LIVE.log[3]], LIVE.log.slice(0, 4), 4, 1, 3]);
  assert.deepStrictEqual(feed(net, turn(3, H[3])).net.reset, 1, 'ruled as it was played');
  const not = (r, n, why) => assert.deepStrictEqual([r.send, r.net.steps.length, r.net.shown, r.net.reset], [[], n, n, 2], why);
  not(back(sync(LIVE, 0, log)), 3, 'the socket was up: the server refused it');
  not(back(sync(LIVE, 0, [...log, { t: 'timeout', turn: 3 }]), lost), 4, 'the shot clock ran out meanwhile');
  not(back(sync(LIVE, 1, log), lost), 3, 'not a step of this seat');
  const astray = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 2)), LIVE.log[2], { t: 'shown', turn: 2, hash: '0'.repeat(16) }, { t: 'mine', step: mine }, lost).net; // the ruling that would set the table right did not come
  not(feed(astray, sync(LIVE, 0, log)), 3, 'played on a table that is not the server\'s');
  not(feed(net, { t: 'end', winner: 1, why: 'forfeit' }), 3, 'the match was over by then: off the table');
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
  const brk = { t: 'shot', turn: 1, shot: { ang: 0, speed: 10, a: 0, b: 0 } };
  const { net, send } = feed(start(hello), sync(NINE, 1), brk, turn(1, hashes({ ...NINE, log: [...NINE.log, brk] })[1]));
  assert.deepStrictEqual([send, net.official.n, net.official.s.breaker], [[], 2, 1]);
});

test('own stats (#253): each seat\'s shots play on the cue the sync gives that seat', () => {
  const ram = { cue: 'ram', power: 10, spin: 5, aim: 5 }, own = { setup: { ...LIVE.setup, cues: [ram, ram] }, log: [{ t: 'shot', turn: 0, shot: { ang: 0.02, speed: 12, a: 0, b: 0 } }] };
  const { net } = feed(start(hello), sync(own, 1)); // a 12 m/s break: past the House Cue's 10.34
  assert.deepStrictEqual([net.say, net.setup.cues, net.official.n], ['', [ram, ram], 1]);
  const brk = { t: 'shot', turn: 1, shot: { ang: 1, speed: 4.5, a: 0, b: 0 } };
  assert.deepStrictEqual(feed(net, brk, turn(1, hashes({ ...own, log: [...own.log, brk] })[1])).send, [], 'the Ram\'s 4.5 m/s ruling matches');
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

test('a beat pings the server, from a socket\'s open on; a ping not answered in 3 s is a socket dead with no close', () => {
  const beat = at => ({ t: 'beat', at });
  let { net } = feed(start(hello), { t: 'open' });
  assert.strictEqual(step(net, beat(1000)).beat, 'ping', 'at once: the server sees the socket live');
  net = step(net, beat(1000)).net;
  assert.strictEqual(step(net, beat(3999)).beat, undefined, 'a pong may still come (a beat from the app back in front)');
  assert.strictEqual(step(net, beat(4000)).beat, 'lost');
  assert.strictEqual(step(feed(net, { t: 'pong' }).net, beat(16_000)).beat, 'ping', 'answered: the next beat pings again');
  assert.strictEqual(step(feed(net, { t: 'closed', code: 1006 }, { t: 'open' }).net, beat(16_000)).beat, 'ping', 'a new socket owes no pong');
  const back = step(net, { t: 'beat', at: 600_000, fresh: true });
  assert.deepStrictEqual([back.beat, back.net.pinged], ['ping', 600_000], 'back in front: a ping out over the suspension is not lost, a new one goes');
});

test('the waiting host asks again for the match; a client told to update does not, so it does not replay it every 15 s', () => {
  assert.strictEqual(asking(start(hello)), true);
  assert.strictEqual(asking(feed(start(hello), sync(LIVE)).net), false, 'in the match');
  assert.strictEqual(asking(feed(start(hello), sync(LIVE, 0, LIVE.log, '0'.repeat(16))).net), false, 'told to update');
  const won = feed(start(hello), { t: 'end', winner: 1, why: 'walkover' }).net;
  assert.deepStrictEqual([won.seat, won.end, asking(won)], [-1, { winner: 1, why: 'walkover' }, false], 'a cup match won by walkover while waiting: over, so not asked again');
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

test('the shot clock run out comes as a step of the server\'s: played next on the screen, and its ruling matches', () => {
  const out = { t: 'timeout', turn: 2 }, log = [...LIVE.log.slice(0, 2), out];
  const { net, send } = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 2)), out);
  assert.deepStrictEqual(next(net), out);
  const r = feed(net, { t: 'shown', turn: 2, hash: hashes({ ...LIVE, log })[2] }, turn(2, hashes({ ...LIVE, log })[2]));
  assert.deepStrictEqual([send, r.send, r.net.official.n, r.net.official.s.hand], [[], [], 3, 'any']);
});

test('a turn-by-turn game (#254) says so in its sync, and its clock is the day the turn has', () => {
  const day = valid.find(m => m.t === 'clock' && m.left === TURN_MS), { net } = feed(start(hello), { ...sync(LIVE), async: true }, day);
  assert.deepStrictEqual([net.async, net.clock], [true, { left: TURN_MS, away: [0, 0] }]);
  assert.strictEqual(feed(start(hello), sync(LIVE)).net.async, false, 'a live match');
});

test('the clocks are kept as the server last sent them, for the screen to count down', () => {
  const c = { t: 'clock', left: 30000, away: [0, 52000] }, { net } = feed(start(hello), sync(LIVE), c);
  assert.deepStrictEqual(net.clock, { left: 30000, away: [0, 52000] });
  assert.deepStrictEqual(feed(net, { t: 'closed', code: 1006 }).net.clock, null, 'not counted down while the socket is down: the server may have stopped it');
  assert.deepStrictEqual(start(hello).clock, null);
});

test('a concede goes out once the match is on; the end, however it came, is kept and takes no more steps', () => {
  assert.deepStrictEqual(feed(start(hello), { t: 'concede' }).send, [], 'not before the sync');
  const on = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 3))).net;
  assert.deepStrictEqual(feed(on, { t: 'concede' }).send, [{ t: 'concede' }]);
  assert.deepStrictEqual(feed(on, { t: 'closed', code: 1006 }, { t: 'concede' }).send, [], 'not while the socket is down: it would be lost');
  const { turn: _, ...mine } = LIVE.log[3], end = { t: 'end', winner: 1, why: 'concede' };
  const { net, send } = feed(on, { t: 'clock', left: 9000, away: [0, 0] }, end, { t: 'mine', step: mine }, { t: 'concede' });
  assert.deepStrictEqual([net.end, net.clock, send], [{ winner: 1, why: 'concede' }, null, []], 'the clocks stop');
  assert.deepStrictEqual(start(hello).end, null);
});

test('a rematch is asked once the match is over; the friend\'s ask is shown, and the new match\'s code kept for the screen to go to', () => {
  const on = feed(start(hello), sync(LIVE, 1)).net;
  assert.deepStrictEqual(feed(on, { t: 'rematch' }).send, [], 'not while it is on');
  const over = feed(on, { t: 'end', winner: 0, why: 'concede' }).net;
  const asked = feed(over, { t: 'rematch' });
  assert.deepStrictEqual([asked.send, asked.net.offers], [[{ t: 'rematch' }], [false, true]]);
  const { net, send } = feed(over, { t: 'rematch', seat: 0 }, { t: 'rematch', code: 'ABCD2345' });
  assert.deepStrictEqual([net.offers, net.next, send], [[true, false], 'ABCD2345', []]);
  assert.deepStrictEqual(feed(net, { t: 'rematch' }).send, [], 'made already');
  const down = feed(asked.net, { t: 'error', error: 'down', message: 'x' }).net;
  assert.deepStrictEqual([down.offers, feed(down, { t: 'rematch' }).send], [[false, false], [{ t: 'rematch' }]], 'D1 could not make it: the button asks again');
  assert.deepStrictEqual(feed(over, { t: 'closed', code: 1006 }, { t: 'rematch' }).send, [], 'not while the socket is down: it would be lost');
  const back = feed(asked.net, { t: 'closed', code: 1006 }, { t: 'open' }, sync(LIVE, 1)).net; // the server sends the asks it has after the sync
  assert.deepStrictEqual([back.offers, feed(back, { t: 'end', winner: 0, why: 'concede' }, { t: 'rematch', seat: 1 }).net.offers], [[false, false], [false, true]], 'an ask on a socket already dead was lost: the button asks again');
  assert.deepStrictEqual([start(hello).offers, start(hello).next], [[false, false], '']);
});

test('an app too old for the server, or for the match, is told to update: the error kept for the screen\'s update button', () => {
  const told = feed(start(hello), valid.find(m => m.t === 'error' && m.error === 'version'), { t: 'closed', code: 4400 }).net;
  assert.deepStrictEqual([told.error, told.stop], ['version', true]);
  assert.strictEqual(feed(start(hello), sync(LIVE, 0, LIVE.log, '0'.repeat(16))).net.error, 'version', 'a match this engine cannot play');
  assert.strictEqual(feed(start(hello), { t: 'error', error: 'later', message: 'x' }).net.error, 'later', 'the server is the older one: no update helps');
  assert.deepStrictEqual([feed(told, { t: 'open' }).net.error, feed(told, sync(LIVE)).net.error], ['', '']);
});

const aim = (turn, ang = 1) => ({ t: 'aim', turn, shot: { ang, speed: 3, a: 0, b: 0.1 } });
test('the opponent\'s aim for the step now is kept, the latest only; their step puts it away; one for another step is dropped', () => {
  const base = feed(start(hello), sync(LIVE, 1, LIVE.log.slice(0, 2))).net;
  const { net } = feed(base, aim(2, 1), aim(2, 1.5));
  assert.deepStrictEqual(net.aim, aim(2, 1.5));
  const inHand = { ...aim(2), at: [0.5, 0.6] };
  assert.deepStrictEqual(feed(base, inHand).net.aim, inHand, 'with the cue ball in hand: where it lies');
  assert.strictEqual(feed(net, LIVE.log[2]).net.aim, null, 'the real shot plays');
  assert.strictEqual(feed(net, sync(LIVE, 1)).net.aim, null, 'a sync starts over');
  for (const late of [aim(1), aim(3)]) assert.deepStrictEqual(feed(base, late).net, base, JSON.stringify(late));
  assert.deepStrictEqual(feed(start(hello), aim(0)).net, start(hello), 'before the sync');
});

test('the player\'s own aim goes out numbered for the step now, changing nothing; not while the socket is down', () => {
  const { net } = feed(start(hello), sync(LIVE, 0, LIVE.log.slice(0, 2)), LIVE.log[2], { t: 'shown', turn: 2, hash: H[2] }), mine = aim(3).shot; // step 2 played, not ruled yet
  const r = step(net, { t: 'aiming', shot: mine });
  assert.deepStrictEqual(r.send, [aim(3)]);
  assert.deepStrictEqual(step(net, { t: 'aiming', shot: mine, at: [0.5, 0.6] }).send, [{ ...aim(3), at: [0.5, 0.6] }], 'the cue ball in hand goes with it');
  assert.strictEqual(r.net, net, 'the same state: the screen does not render for it (device.ts useNet)');
  assert.deepStrictEqual(feed(net, { t: 'closed', code: 1006 }, { t: 'aiming', shot: mine }).send, []);
  assert.strictEqual(feed(net, aim(3), { t: 'mine', step: LIVE.log[3] }).net.aim, null, 'a forged aim at the player\'s own step goes with it');
});

test('the opponent\'s cue glides from where it is drawn to the aim heard over 125 ms, the time between aims sent, turning the short way round', () => {
  const from = { ang: 3, speed: 2, a: 0, b: -0.2 }, to = { ang: -3, speed: 4, a: 0.2, b: 0.2, elev: 0.6 };
  assert.deepStrictEqual(glide(from, to, 0), { ...from, elev: 0 });
  const half = glide(from, to, 62.5);
  assert.ok(Math.abs(half.ang - Math.PI) < 1e-12, `half way through pi, not through 0: ${half.ang}`);
  assert.deepStrictEqual([half.speed, half.a, half.b, half.elev], [3, 0.1, 0, 0.3]);
  assert.notStrictEqual(glide(from, to, 100), to, 'not there yet: no stall before the next aim');
  assert.strictEqual(glide(from, to, 125), to, 'there: the aim heard itself');
  assert.strictEqual(glide(from, to, 250), to);
});

test('a ranked match (#256): both season points from the sync, then the result\'s points, or not counted', () => {
  const ranked = { ...sync(LIVE, 1), ranked: [1500, 1712] };
  let { net } = feed(start(hello), ranked);
  assert.deepStrictEqual([net.ranked, net.rated], [[1500, 1712], null]);
  assert.deepStrictEqual(feed(net, { t: 'rated', pts: [1490, 1730] }).net.rated, [1490, 1730]);
  assert.deepStrictEqual(feed(net, { t: 'rated' }).net.rated, false, 'played each other today: unrated');
  assert.deepStrictEqual(feed(start(hello), sync(LIVE, 1)).net.ranked, null, 'not a ranked match');
  assert.strictEqual(feed(start(hello), { ...ranked, unrated: true }).net.rated, false, 'the pair was rated today: unrated from the start');
  assert.deepStrictEqual(feed(feed(net, { t: 'rated', pts: [1490, 1730] }).net, ranked).net.rated, [1490, 1730], 'a sync again keeps the result');
  assert.deepStrictEqual([foePts(net), foePts(feed(start(hello), { ...ranked, unrated: true }).net), foePts(feed(start(hello), sync(LIVE, 1)).net)], [1500, undefined, undefined], 'pay by the opponent only in a match that counts');
});

test('a ranked 9-ball match (#264) reads as a ranked 8-ball one: its season points, its result, and pay by the opponent', () => {
  const { net } = feed(start(hello), { ...sync(NINE, 1), ranked: [1650, 1500] });
  assert.deepStrictEqual([net.setup.game, net.ranked, net.rated, foePts(net)], [9, [1650, 1500], null, 1650]);
  assert.deepStrictEqual(feed(net, { t: 'rated', pts: [1640, 1515] }).net.rated, [1640, 1515]);
});
