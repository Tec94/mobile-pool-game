// Run: npm test. Display names (src/online/names.ts): the word filter the app and the Worker share, and the names shown.
import assert from 'node:assert';
import test from 'node:test';
import { checkName, generated, shown } from './names.ts';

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
