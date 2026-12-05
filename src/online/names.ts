// Display names, one module for the app (an instant reason while typing) and the Worker (the authority: site/worker.js).
// Names are plain ASCII, so the filter only has to see through case, digits for letters, separators and repeated letters.

export type Named = { name: string } | { reason: string };

// Blocked roots, each matched with every letter repeatable (fuuuck). ANY: anywhere in a word, and across words when the
// root has 5+ letters or the name is spelled out a letter at a time (f u c k), so "Mis hit" and "Push it" stay names.
// WORD: short roots that sit inside harmless words (bass, Hancock, grape, torpedo), and the names of the game's own people,
// so only a whole word, or the whole name with its separators taken out (a s s).
// shortcut: a compact list, English only, look-alikes only for digits and the worst slur (l for i); grow it from reports.
const ANY = ['fuck', 'fuk', 'phuck', 'fvck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'nigg', 'nlgg', 'niga', 'niger', 'fagg', 'faggot', 'pussy',
  'penis', 'vagina', 'porn', 'nazi', 'hitler', 'retard', 'tranny', 'wanker', 'wanking', 'twat', 'bastard', 'asshole', 'jizz', 'wetback', 'beaner',
  'dickhead', 'cocksuck', 'kkk', 'admin', 'moderator', 'runout'];
const WORD = ['ass', 'fag', 'dick', 'cock', 'cum', 'tit', 'tits', 'wank', 'rape', 'raper', 'rapist', 'pedo', 'kike', 'spic', 'chink', 'gook', 'coon',
  'dyke', 'paki', 'kys', 'sex', 'mod', 'support', 'staff', 'official'];
// Harmless phrases a WORD root stands in, taken out first.
const SAFE = /\bcum[ _-]+laude\b/g;
const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
const loose = (root: string) => new RegExp(root.split('').map(c => `${c}+`).join(''));
const anyRe = ANY.map(loose), longRe = ANY.filter(r => r.length >= 5).map(loose), wordRe = WORD.map(w => new RegExp(`^${loose(w).source}$`));

export function checkName(raw: unknown): Named {
  const name = typeof raw === 'string' ? raw.trim().replace(/ +/g, ' ') : '';
  if (name.length < 3 || name.length > 16) return { reason: 'Use 3 to 16 characters.' };
  if (!/^[A-Za-z0-9 _-]+$/.test(name)) return { reason: 'Use letters, numbers, spaces, _ and - only.' };
  const plain = name.toLowerCase().replace(/[0-9]/g, d => LEET[d] ?? d).replace(SAFE, 'laude'), words = plain.split(/[ _-]+/), joined = words.join('');
  const spelled = words.filter(w => w.length === 1).length * 2 >= words.length; // half the words or more are single letters
  if (words.some(w => anyRe.some(r => r.test(w))) || (spelled ? anyRe : longRe).some(r => r.test(joined))
    || [...words, joined].some(w => wordRe.some(r => r.test(w)))) return { reason: 'Pick another name.' };
  return { name };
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
