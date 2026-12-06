// Run: npm test. Display names (src/online/names.ts): the word filter the app and the Worker share, and the names shown.
import assert from 'node:assert';
import test from 'node:test';
import { checkChat, checkName, generated, shown } from './names.ts';

const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const refused = (raw, msg) => assert.strictEqual(typeof checkName(raw).reason, 'string', msg ?? JSON.stringify(raw));

test('a name is kept trimmed, with runs of spaces made one', () => {
  eq(checkName('  Jack   Pool '), { name: 'Jack Pool' });
  eq(checkName('Eight_Ball-99'), { name: 'Eight_Ball-99' });
});

test('3 to 16 characters: letters, digits, spaces, _ and -', () => {
  for (const n of ['ab', '  ab  ', 'a'.repeat(17), '', 7, null, undefined, ['Jack'], 'Jack!', 'Jack.Pool', 'Ñandú', 'Pool😀', 'Jack\nPool', 'Jack\tPool']) refused(n);
  eq(checkName('abc'), { name: 'abc' }); eq(checkName('a'.repeat(16)), { name: 'a'.repeat(16) });
  assert.notStrictEqual(checkName('ab').reason, checkName('Jack!').reason, 'each says what is wrong');
});

test('profanity and slurs are refused through case, digits for letters, spacing and repeated letters', () => {
  for (const n of ['fuck', 'FuCk', 'f u c k', 'f_u_c_k', 'f-u-c-k', 'fuuuuck', 'phuckfuck', 'xXfuckXx', 'sh1t', 'B1TCH', 'n1gg3r', 'n i g g a', 'f4gg0t', 'cunt', 'kys', 'a s s', 'Bad Ass', 'r4pe', 'h1tler', 'Admin', 'RunoutTeam'])
    refused(n);
  assert.match(checkName('fuck').reason, /another name/i);
});
test('more roots, and look-alike spellings of the worst ones', () => {
  for (const n of ['dickhead', 'Dick Head', 'cocksucker', 'pedo', 'Pedo Bear', 'rapist', 'raper', 'fuk', 'phuck', 'fvck', 'KKK', 'kkk 88', 'nlgger', 'Wanker'])
    refused(n);
});
test('a short root split across words (mis hit) is a name; one spelled out a letter at a time (f u c k) is not', () => {
  for (const n of ['Mis hit', 'Push it', 'Cum Laude', 'Wankel', 'Torpedo', 'Draper', 'Scraper']) eq(checkName(n), { name: n });
  for (const n of ['f u c k', 's h i t', 'sh i t', 'f u ck', 'b i t c h', 'Cum', 'Big Cum', 'xx cunt xx', 'Bad Bitch', 'dick head']) refused(n);
});
test('names that pass for the game\'s own people are refused', () => {
  for (const n of ['Runout', 'Support', 'Runout Support', 'Staff', 'Pool Staff', 'Official', 'Official Jack', 'Admin', 'Moderator', 'Mod', 'Mod Jack', 'M0D'])
    refused(n);
  for (const n of ['Supporter', 'Staffy', 'Unofficially', 'Modern', 'Model Ball']) eq(checkName(n), { name: n });
});
test('words that only contain a short blocked word stay allowed', () => {
  for (const n of ['Bass Player', 'Classic', 'Hancock', 'Dickens', 'Grape Drape', 'Cocktail', 'Assassin', 'Therapist', 'Scrapes', 'Spice Rack'])
    eq(checkName(n), { name: n });
});

const PIDS = ['0123456789AB', 'ZZZZZZZZZZZZ', 'K7D2M9QX4T0P', 'AAAAAAAAAAAB', 'BAAAAAAAAAAA'];
test('a generated name comes from the public id alone, passes the filter and differs between players', () => {
  for (const pid of PIDS) { const g = generated(pid); eq(checkName(g), { name: g }, pid); eq(generated(pid), g); }
  eq(new Set(PIDS.map(generated)).size, PIDS.length);
});
test('the name shown to others: the typed one, but never an under-13\'s, and a generated one when there is none', () => {
  const pid = PIDS[2];
  eq(shown({ pid, name: 'Jack', band: 'adult' }), 'Jack');
  eq(shown({ pid, name: 'Jack', band: 'unknown' }), 'Jack');
  eq(shown({ pid, name: 'Jack', band: 'under13' }), generated(pid));
  eq(shown({ pid, name: null, band: '16to17' }), generated(pid));
});

// Chat (#252): the same roots, in a line of up to 80 characters that may not carry a way to reach the player elsewhere.
const blocked = (raw, msg) => assert.strictEqual(typeof checkChat(raw).reason, 'string', msg ?? JSON.stringify(raw));
test('a chat line is kept trimmed, 1 to 80 characters', () => {
  eq(checkChat('  Nice shot!  '), { text: 'Nice shot!' });
  eq(checkChat('x'.repeat(80)), { text: 'x'.repeat(80) });
  for (const t of ['', '   ', 'x'.repeat(81), 5, null, undefined]) blocked(t);
});
test('a chat line is letters, digits, spaces and plain punctuation', () => {
  eq(checkChat('Good game (close one): "unlucky" - well played; again?'), { text: 'Good game (close one): "unlucky" - well played; again?' });
  for (const t of ['hi <3', 'hi\nthere', 'snap me @jack', 'gg 😀', 'Ñandú', 'a/b', 'hi#1']) blocked(t);
});
test('a chat line carries no way to reach the player elsewhere: no link, address or number', () => {
  for (const t of ['http stuff', 'see www.runout', 'jack.com', 'jack .NET', 'go to pool.gg', 'jack.io now', 'call 555123', 'call 555 123 4567', 'code 12-34-56 (ok)'])
    blocked(t);
  for (const t of ['555:123:4567', '5,5,5,1,2,3,4']) blocked(t);
  for (const t of ['Nice shot. gg', 'won 5-3', '2 more racks', 'shot at 10.5 speed', 'Good game. Come on!', '2,000 coins']) eq(checkChat(t), { text: t });
});
test('a chat line with a blocked root is refused, through case, digits, spacing and repeats; names of staff are fine in chat', () => {
  for (const t of ['fuck you', 'what a B1TCH move', 'f u c k off', 'kys', 'what an ass', 'Sh1iiit', 'n i g g a please', 'dick head']) blocked(t);
  // Through punctuation inside a word (! for i), and a root split across two words.
  for (const t of ['sh.it', 'fu ck', 'b!tch', 'phuk u', 'what a sh it shot', 'a.s.s']) blocked(t);
  for (const t of ['Mis hit, push it', 'Classic bank shot', 'Runout is fun', 'Admin of the table', 'The staff support is good', 'Cum laude shot', 'Assassin',
    'sorry, mishit', 'Mis-hit again', 'Off to Phuket', 'a bit chalky', 'Nice shot!', 'is it? yes']) eq(checkChat(t), { text: t });
});
test('ordinary chat passes: two words that make a short root, scores, and words run together by punctuation', () => {
  // Two words run together are checked for the ANY roots only: go ok, co on, see x would make the WORD roots gook, coon, sex.
  for (const t of ['did that go ok?', 'go ok', 'good go, ok', 'co on', 'see x', 'bas set',
    // Digits on their own are numbers, not letters: 455 is no ass, 7 1 7 no tit.
    '4 5 5 left', "it's 4-5-5", '455', '7 1 7', 'the 8-ball',
    // - . , between words is a word break unless every piece is two letters or fewer (sh.it, a.s.s stay refused).
    'yes.hit it', 'nice push.it went in', 'push-it', 'push.it', 'smash-it', 'finish-it', 'cash-it', 'dash-it', 'push...it', 'push,it']) eq(checkChat(t), { text: t });
  for (const t of ['sh.it', 'a.s.s', 'f.u.c.k', 'fu.ck', 's-h-i-t', 'sh1t', 'fu ck off', 'fu!ck']) blocked(t);
});
