// Gifts and news to every player (src/account/broadcast.ts): makes the SQL to run on the live D1, and runs nothing itself.
// Each one needs Jack's OK first: every player gets it. Run from site/:
//   node scripts/broadcast.mjs send <json file>   { "id", "title", "text", "loot", "starts" (optional: now), "ends" }, e.g.
//     { "id": "new-year-2027", "title": "New Year gift", "text": "Thanks for playing.", "ends": "2027-01-10T23:00:00+01:00",
//       "loot": [{ "kind": "coins", "n": 1000 }, { "kind": "case", "case": "hard", "n": 1 }] }
//     other loot: diamonds, chalk; piece or cue with "id" (src/progress/cues.ts); wild with "rarity" 0 to 3. [] = news only.
//   node scripts/broadcast.mjs end <id>           ends one now: gone at a phone's next look (5 minutes at most); a card already up can still be claimed
//   node scripts/broadcast.mjs list               the last 20
// Then: node scripts/broadcast.mjs send gift.json > gift.sql, and npx wrangler d1 execute runout-waitlist --remote --file gift.sql
// (never --command "<sql>": a shell eats the quotes and the $ in it).
// An id is never used again: the players who claimed it have it in their saves, and the insert fails on it.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MOST, readBroadcast, TEXT, TILES, TITLE } from '../../src/account/broadcast.ts';

const DAY = 864e5, LONGEST = 31;
const ms = (v, name) => { const t = typeof v === 'string' && /(Z|[+-]\d\d:\d\d)$/.test(v) ? Date.parse(v) : NaN; if (Number.isNaN(t)) throw Error(`${name}: a date and time with its zone, e.g. 2027-01-10T23:00:00+01:00`); return t; };
const q = s => `'${s.replace(/'/g, "''")}'`;
// The checks are the app's own (readBroadcast), so what passes here shows on a phone.
export function send(o, now = Date.now()) {
  const starts = o.starts === undefined ? now : ms(o.starts, 'starts'), ends = ms(o.ends, 'ends'), b = readBroadcast({ ...o, ends });
  if (!b) throw Error(`refused: id a-z 0-9 - (3 to 40), title 1 to ${TITLE} characters, text 1 to ${TEXT}, loot at most ${TILES} of ${JSON.stringify(MOST)}`);
  if (ends <= now || ends <= starts || ends - starts > LONGEST * DAY) throw Error(`ends: after now and after starts, at most ${LONGEST} days later`);
  return `INSERT INTO broadcasts (id, title, text, loot, starts, ends) VALUES (${q(b.id)}, ${q(b.title)}, ${q(b.text)}, ${q(JSON.stringify(b.loot))}, ${starts}, ${ends});`;
}
export function end(id, now = Date.now()) {
  if (!/^[a-z0-9-]{3,40}$/.test(id ?? '')) throw Error(`not an id: ${JSON.stringify(id)}`);
  return `UPDATE broadcasts SET ends = ${now} WHERE id = '${id}' AND ends > ${now} RETURNING id;`;
}
export const list = () => "SELECT id, title, text, loot, datetime(starts / 1000, 'unixepoch') AS starts_utc, datetime(ends / 1000, 'unixepoch') AS ends_utc FROM broadcasts ORDER BY starts DESC LIMIT 20;";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'send' && arg) console.log(send(JSON.parse(readFileSync(arg, 'utf8')))); else if (cmd === 'end') console.log(end(arg)); else if (cmd === 'list') console.log(list());
  else throw Error('usage: node scripts/broadcast.mjs send <json file> | end <id> | list');
}
