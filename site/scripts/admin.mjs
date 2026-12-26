// Jack's cheat and cost tools (#260), run from site/ against the live D1 with wrangler (no admin web page):
//   npm run flags                 the flagged players and their ranked stats, for review
//   npm run wipe -- <pid>         their ranked ratings (8- and 9-ball) back to the start, off the ranked boards, their stats cleared
//   npm run ban -- <pid>          no online play: the account's secret id and every login of it (Apple, Google, email),
//                                 so signing in again on a new install comes back banned; off every board and the Shelf
//   npm run unban -- <pid>        the ban lifted
//   npm run costs                 the cost guard's daily projections of the month's bill
//   npm run feedback              the last 200 in-game feedback notes, newest first
//   npm run predeploy             fails when the live DB misses a table or column of schema.sql (npm run deploy runs it first)
// A pid is the public player id (12 characters, Crockford base32, as the app shows it): checked before it goes in any
// SQL, and only [0-9A-Z] can pass, so it is safe in the statement. wrangler is run without a shell: its own script, by node,
// as Windows can't start the wrangler.cmd shim without one.
// "Device" in a ban is the install's account (the secret id): no other device identifier is collected (PRIVACY.md).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { START } from '../../src/online/rating.ts';
import { shown } from '../../src/online/names.ts';

const PID = /^[0-9A-HJKMNP-TV-Z]{12}$/; // worker.js PID
const pidOf = v => { const p = typeof v === 'string' ? v.trim().toUpperCase() : ''; if (!PID.test(p)) throw Error(`not a player id: ${JSON.stringify(v)}`); return p; };
// The id and the logins of the player with public id p, as rows (kind, key) of bans.
const keys = p => `SELECT 'id', id FROM players WHERE pid = '${p}' UNION ALL SELECT provider, subject FROM logins WHERE id = (SELECT id FROM players WHERE pid = '${p}')`;

// Names every column of every table in schema.sql and reads no row: a missing one is an error, so the deploy stops there.
function every() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return db.prepare("SELECT m.name AS t, group_concat(c.name, ', ') AS cols FROM sqlite_master m, pragma_table_info(m.name) c WHERE m.type = 'table' GROUP BY m.name").all()
    .map(({ t, cols }) => `SELECT ${cols} FROM ${t} LIMIT 0`).join('; ');
}

// The SQL of a command for player arg (flags, costs and tables take none); now = ms since 1970, the ban's time. wipe, ban and
// unban first count the players with that id (done reads it).
export function sql(cmd, arg, now = Date.now()) {
  if (['wipe', 'ban', 'unban'].includes(cmd)) return `SELECT COUNT(*) AS n FROM players WHERE pid = '${pidOf(arg)}'; ${change(cmd, pidOf(arg), now)}`;
  if (cmd === 'flags') return `SELECT a.*, p.name, p.band, p.muted, r8.pts AS pts8, r9.pts AS pts9, EXISTS (SELECT 1 FROM bans WHERE kind = 'id' AND key = p.id) AS banned
    FROM accuracy a LEFT JOIN players p ON p.pid = a.pid LEFT JOIN ratings r8 ON r8.pid = a.pid AND r8.game = 8 LEFT JOIN ratings r9 ON r9.pid = a.pid AND r9.game = 9
    WHERE a.flagged IS NOT NULL ORDER BY a.flagged DESC`;
  if (cmd === 'costs') return 'SELECT day, round(usd, 2) AS usd, alerted FROM costs ORDER BY day DESC LIMIT 62';
  if (cmd === 'feedback') return 'SELECT substr(ts, 1, 16) AS ts, mood, note, at, mode, v, os, level, country FROM feedback ORDER BY ts DESC LIMIT 200';
  if (cmd === 'tables') return every();
  throw Error(`unknown command: ${cmd}`);
}

// wipe, ban or unban of player p. The scores triggers take a deleted row out of the board's buckets.
// An unban does not put the tables of the player back on the Shelf.
// shortcut: unban lifts the id and the logins on it now; a banned login that has since moved to another install's id stays
// banned until that player is unbanned too, look the moved login up in bans if an appeal ever needs it.
function change(cmd, p, now) {
  if (cmd === 'wipe') return `UPDATE ratings SET r = ${START.r}, rd = ${START.rd}, vol = ${START.vol}, pts = ${START.r} WHERE pid = '${p}'; DELETE FROM scores WHERE pid = '${p}' AND board LIKE 'ranked%'; DELETE FROM accuracy WHERE pid = '${p}';`;
  if (cmd === 'ban') return `INSERT OR IGNORE INTO bans (kind, key, at) SELECT *, ${now} FROM (${keys(p)}); DELETE FROM scores WHERE pid = '${p}'; UPDATE tables SET state = 2 WHERE pid = '${p}';`;
  return `DELETE FROM bans WHERE (kind, key) IN (${keys(p)});`;
}
// What a wipe, ban or unban says, from wrangler's JSON: one result a statement, the first sql()'s count.
export const done = (cmd, arg, out) => `${cmd} ${pidOf(arg)}: ${out[0]?.results?.[0]?.n ? 'done' : 'no such player'}`;

// flags' rows as a table: the mean and spread of the misses (mm) and of the decision times (s), the stats' way of
// reading them (src/online/accuracy.ts suspect).
const spread = (sum, sq, n, d) => { const m = sum / n; return n ? `${m.toFixed(d)} ± ${Math.sqrt(Math.max(0, sq / n - m * m)).toFixed(d)}` : '-'; };
export const report = rows => rows.map(r => ({ pid: r.pid, name: shown(r), flagged: new Date(r.flagged).toISOString().slice(0, 10), shots: r.shots, pots: r.pots,
  'miss mm': spread(r.off, r.off2, r.pots, 1), decisions: r.n, 's to shoot': spread(r.t, r.t2, r.n, 1), pts8: r.pts8 === null ? null : Math.round(r.pts8), pts9: r.pts9 === null ? null : Math.round(r.pts9), banned: !!r.banned }));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, arg] = process.argv.slice(2);
  let out;
  try { out = execFileSync(process.execPath, [fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'd1', 'execute', 'runout-waitlist', '--remote', '--json', '--command', sql(cmd, arg)], { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] }); }
  catch (e) { console.error(e.stdout || e.message); process.exit(1); } // with --json wrangler says what is wrong on stdout
  const res = JSON.parse(out), rows = res.at(-1)?.results ?? [];
  if (cmd === 'flags') console.table(report(rows)); else if (cmd === 'costs') console.table(rows); else if (cmd === 'tables') console.log(`live DB: all ${res.length} tables are there`); else if (cmd === 'feedback') console.table(rows.map(r => ({ ...r, mood: ['not great', 'ok', 'love it'][r.mood] ?? '' }))); else console.log(done(cmd, arg, res));
}
