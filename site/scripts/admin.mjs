// Jack's cheat and cost tools (#260), run from site/ against the live D1 with wrangler (no admin web page):
//   npm run flags                 the flagged players and their ranked stats, for review
//   npm run wipe -- <pid>         their ranked rating back to the start, off the ranked board, their stats cleared
//   npm run ban -- <pid>          no online play: the account's secret id and every login of it (Apple, Google, email),
//                                 so signing in again on a new install comes back banned; off every board
//   npm run unban -- <pid>        the ban lifted
//   npm run costs                 the cost guard's daily projections of the month's bill
// A pid is the public player id (12 characters, Crockford base32, as the app shows it): checked before it goes in any
// SQL, and only [0-9A-Z] can pass, so it is safe in the statement. wrangler is run without a shell.
// "Device" in a ban is the install's account (the secret id): no other device identifier is collected (PRIVACY.md).
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { START } from '../../src/online/rating.ts';
import { shown } from '../../src/online/names.ts';

const PID = /^[0-9A-HJKMNP-TV-Z]{12}$/; // worker.js PID
const pidOf = v => { const p = typeof v === 'string' ? v.trim().toUpperCase() : ''; if (!PID.test(p)) throw Error(`not a player id: ${JSON.stringify(v)}`); return p; };
// The id and the logins of the player with public id p, as rows (kind, key) of bans.
const keys = p => `SELECT 'id', id FROM players WHERE pid = '${p}' UNION ALL SELECT provider, subject FROM logins WHERE id = (SELECT id FROM players WHERE pid = '${p}')`;

// The SQL of a command for player arg (flags and costs take none); now = ms since 1970, the ban's time.
export function sql(cmd, arg, now = Date.now()) {
  if (cmd === 'wipe') {
    const p = pidOf(arg); // the scores triggers take the row out of the board's buckets
    return `UPDATE ratings SET r = ${START.r}, rd = ${START.rd}, vol = ${START.vol}, pts = ${START.r} WHERE pid = '${p}' AND game = 8; DELETE FROM scores WHERE pid = '${p}' AND board = 'ranked8'; DELETE FROM accuracy WHERE pid = '${p}';`;
  }
  if (cmd === 'ban') { const p = pidOf(arg); return `INSERT OR IGNORE INTO bans (kind, key, at) SELECT *, ${now} FROM (${keys(p)}); DELETE FROM scores WHERE pid = '${p}';`; }
  if (cmd === 'unban') return `DELETE FROM bans WHERE (kind, key) IN (${keys(pidOf(arg))});`;
  if (cmd === 'flags') return `SELECT a.*, p.name, p.band, p.muted, r.pts, EXISTS (SELECT 1 FROM bans WHERE kind = 'id' AND key = p.id) AS banned
    FROM accuracy a LEFT JOIN players p ON p.pid = a.pid LEFT JOIN ratings r ON r.pid = a.pid AND r.game = 8 WHERE a.flagged IS NOT NULL ORDER BY a.flagged DESC`;
  if (cmd === 'costs') return 'SELECT day, round(usd, 2) AS usd, alerted FROM costs ORDER BY day DESC LIMIT 62';
  throw Error(`unknown command: ${cmd}`);
}

// flags' rows as a table: the mean and spread of the misses (mm) and of the decision times (s), the stats' way of
// reading them (src/online/accuracy.ts suspect).
const spread = (sum, sq, n, d) => { const m = sum / n; return n ? `${m.toFixed(d)} ± ${Math.sqrt(Math.max(0, sq / n - m * m)).toFixed(d)}` : '-'; };
export const report = rows => rows.map(r => ({ pid: r.pid, name: shown(r), flagged: new Date(r.flagged).toISOString().slice(0, 10), shots: r.shots, pots: r.pots,
  'miss mm': spread(r.off, r.off2, r.pots, 1), decisions: r.n, 's to shoot': spread(r.t, r.t2, r.n, 1), pts: r.pts === null ? null : Math.round(r.pts), banned: !!r.banned }));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, arg] = process.argv.slice(2);
  const out = execFileSync('wrangler', ['d1', 'execute', 'runout-waitlist', '--remote', '--json', '--command', sql(cmd, arg)], { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });
  const rows = JSON.parse(out).at(-1)?.results ?? [];
  if (cmd === 'flags') console.table(report(rows)); else if (cmd === 'costs') console.table(rows); else console.log(`${cmd} ${arg.trim().toUpperCase()}: done`);
}
