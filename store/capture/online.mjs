import { chromium, open, PROFILE, SETTINGS } from './lib.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
// The Ranked 8 board, top view. The web copy has no server: /api/profile and /api/board answer from here.
const ME = { pid: 'R7KQ2M9X4TZB', code: 'K4P8Z2', name: 'You', band: 'adult', named: true };
const TOP = [['Vesna', 2214], ['dutchdraw', 2131], ['Kofi_A', 2046], ['nineonthe9', 1968], ['Marisol', 1902], ['Haruto', 1861],
  ['You', 1812], ['bankshot_bo', 1790], ['Ines', 1764], ['Teodor', 1733], ['lagspeed', 1702], ['Priya K', 1688], ['Okon', 1641]];
const pid = i => [...'7XKQ2M9RHD4PZ6WBTYC3N8FJ5VGS0'].map((c, j, a) => a[(j * 7 + i * 11 + ((i * j) % 5)) % a.length]).join('').slice(0, 12); // made-up ids as the server makes them (12 of its letters, no I L O U), none in sequence
const b = await chromium.launch();
mkdirSync('raw/69', { recursive: true });
const p = await open(b, 440, 956, { 'profile.json': PROFILE, 'settings.json': SETTINGS, 'online.json': { terms: 1, band: 'adult' }, 'tournament.json': JSON.parse(readFileSync('run.json', 'utf8')),
  'scenarios.json': JSON.parse(readFileSync('stars.json', 'utf8')), 'learn.json': ['aim', 'power', 'follow', 'draw', 'stun', 'side', 'bank', 'kick'] }, 3); // menus.mjs' saves: the same coins and chalk in the header
await p.route('**/api/**', (r, q) => {
  const u = new URL(q.url()).pathname, body = q.postDataJSON?.() ?? {};
  if (u === '/api/profile') return r.fulfill({ json: ME });
  if (u === '/api/board') return r.fulfill({ json: { board: body.board, self: false, rows: TOP.slice(0, body.n).map(([name, score], i) => ({ pid: name === 'You' ? ME.pid : pid(i), name, score, rank: i + 1, ...(name === 'You' && { me: true }) })) } });
  return r.fulfill({ json: { ok: true } });
});
await p.getByText('Online', { exact: true }).first().click();
await p.getByText('Leaderboards', { exact: true }).first().click({ timeout: 20000 });
await p.getByText('Ranked 8', { exact: true }).first().click({ timeout: 20000 });
await p.getByText('Vesna').waitFor({ timeout: 20000 }); await p.waitForTimeout(800);
await p.screenshot({ path: 'raw/69/online.png' });
await b.close();
