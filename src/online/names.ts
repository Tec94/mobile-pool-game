// Display names and chat lines (#252), one module for the app (an instant reason while typing) and the Worker (the
// authority: site/worker.js). Both are plain ASCII, so the filter only has to see through case, digits for letters,
// separators and repeated letters.

import { CHAT } from './protocol.ts';

export type Named = { name: string } | { reason: string };

// Blocked roots, each matched with every letter repeatable (fuuuck). ANY: anywhere in a word, and across words when the
// root has 5+ letters or the name is spelled out a letter at a time (f u c k), so "Mis hit" and "Push it" stay names.
// WORD: short roots that sit inside harmless words (bass, Hancock, grape, torpedo, Phuket), so only a whole word, or the
// whole name with its separators taken out (a s s).
// shortcut: a compact list, English only, look-alikes only for digits and the worst slur (l for i); grow it from reports.
const ANY = ['fuck', 'fuk', 'phuck', 'fvck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'nigg', 'nlgg', 'niga', 'niger', 'fagg', 'faggot', 'pussy',
  'penis', 'vagina', 'porn', 'nazi', 'hitler', 'retard', 'tranny', 'wanker', 'wanking', 'twat', 'bastard', 'asshole', 'jizz', 'wetback', 'beaner',
  'dickhead', 'cocksuck', 'kkk'];
const WORD = ['ass', 'fag', 'dick', 'cock', 'cum', 'tit', 'tits', 'wank', 'rape', 'raper', 'rapist', 'pedo', 'kike', 'spic', 'chink', 'gook', 'coon',
  'dyke', 'paki', 'kys', 'sex', 'phuk'];
// Names that pass for the game's own people: refused in names only, as ANY and WORD.
const STAFF = ['admin', 'moderator', 'runout'], STAFF_WORD = ['mod', 'support', 'staff', 'official'];
// Harmless words a root stands in, taken out first.
const SAFE = /\bcum[ _-]+laude\b|\bmishits?\b/g;
const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
const loose = (root: string) => new RegExp(root.split('').map(c => `${c}+`).join(''));
const whole = (w: string) => new RegExp(`^${loose(w).source}$`);
const NAMED = [...ANY, ...STAFF], anyRe = NAMED.map(loose), longRe = NAMED.filter(r => r.length >= 5).map(loose), wordRe = [...WORD, ...STAFF_WORD].map(whole);
// Chat lines: the roots but STAFF, ANY anywhere and WORD whole; PAIR = an ANY root whole, for two words run together.
const LINE = [...ANY.map(loose), ...WORD.map(whole)], PAIR = ANY.map(whole);
const has = (roots: RegExp[], words: string[]) => words.some(w => roots.some(r => r.test(w)));
// Lower case, digits read as letters, the SAFE words taken out.
const plainOf = (text: string) => text.toLowerCase().replace(/[0-9]/g, d => LEET[d] ?? d).replace(SAFE, '');

export function checkName(raw: unknown): Named {
  const name = typeof raw === 'string' ? raw.trim().replace(/ +/g, ' ') : '';
  if (name.length < 3 || name.length > 16) return { reason: 'Use 3 to 16 characters.' };
  if (!/^[A-Za-z0-9 _-]+$/.test(name)) return { reason: 'Use letters, numbers, spaces, _ and - only.' };
  const words = plainOf(name).split(/[ _-]+/), joined = words.join('');
  const spelled = words.filter(w => w.length === 1).length * 2 >= words.length; // half the words or more are single letters
  if (has(anyRe, words) || has(spelled ? anyRe : longRe, [joined]) || has(wordRe, [...words, joined])) return { reason: 'Pick another name.' };
  return { name };
}

// A link or an address (@ is not a chat character at all), and a run of 6 digits or more however split (a phone number).
// shortcut: spelled-out ones (jack dot com, jack . com) pass, and scores in a row (won 5-3 7-2 9-1) and unlucky.me are
// refused. Below, a root broken by punctuation into longer pieces (fu.cking, sh.itty) and digits on their own for letters
// (a 5 5) pass. Grow the lists from reports.
const LINK = /http|www\.|\.(com|net|org|io|gg|co|me|tv|xyz|app|ly)\b/i;
export type Chatted = { text: string } | { reason: string };
export function checkChat(raw: unknown): Chatted {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text || text.length > CHAT) return { reason: `Use 1 to ${CHAT} characters.` };
  if (!/^[A-Za-z0-9 .,!?'"\-:;()]+$/.test(text)) return { reason: 'Use letters, numbers and plain punctuation only.' };
  if (LINK.test(text) || /\d{6}/.test(text.replace(/(\d)[ .,:()-]+(?=\d)/g, '$1'))) return { reason: 'Links and numbers to reach you are not sent.' };
  // Each word, each word with the punctuation in it taken out (sh.it, b!tch: ! for i), each two words run together as a
  // whole ANY root (fu ck; not a WORD one: go ok, co on), and each run of words spelled out a letter at a time (f u c k).
  // Not across more words: a line is long enough to join harmless ones into a root (a bit chalky). Digits are letters only
  // in a word that has letters: 455 and 7 1 7 are numbers. - . , : ; break a word (push-it, yes.hit) unless every piece
  // is two letters or fewer (sh.it, a.s.s).
  const plain = plainOf(text.replace(/\S+/g, w => (/[a-z]/i.test(w) ? w : w.replace(/\d/g, ' '))));
  const words = plain.split(/[^a-z]+/).filter(Boolean);
  const bare = plain.split(' ').flatMap(w => {
    const bits = w.replace(/!/g, 'i').split(/[-.,:;]+/).map(b => b.replace(/[^a-z]/g, '').replace(SAFE, '')).filter(Boolean);
    return bits.every(b => b.length <= 2) ? [bits.join('')] : bits;
  }).filter(Boolean);
  const spelled = (words.join(' ').match(/\b[a-z](?: [a-z]\b)+/g) ?? []).map(r => r.replace(/ /g, ''));
  const pairs = [bare, words].flatMap(a => a.slice(1).map((w, i) => a[i] + w)); // words too: fu!ck
  if (has(LINE, [...words, ...bare, ...spelled]) || has(PAIR, pairs)) return { reason: 'Say it another way.' };
  return { text };
}

// A name made from the public id (SteadyBank42): the same on every device, and never typed by anyone.
const ADJ = ['Swift', 'Lucky', 'Steady', 'Bold', 'Quiet', 'Sharp', 'Clever', 'Calm', 'Brave', 'Rapid', 'Sly', 'Cool', 'Bright', 'Keen', 'Neat', 'Smooth'];
const NOUN = ['Cue', 'Break', 'Bank', 'Pocket', 'Rail', 'Chalk', 'Spin', 'Combo', 'Draw', 'Masse', 'Rack', 'Shot', 'Stroke', 'Cushion', 'Eight', 'Nine'];
export function generated(pid: string) {
  const h = [...pid].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
  return `${ADJ[h % 16]}${NOUN[(h >>> 4) % 16]}${(h >>> 8) % 100}`;
}
// The name every read for others serves: an under-13 player's typed name never, whatever is stored.
export const shown = (p: { pid: string; name: string | null; band: string }) => (p.band !== 'under13' && p.name) || generated(p.pid);
