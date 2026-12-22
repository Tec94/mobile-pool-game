import { chromium, open, PROFILE, SETTINGS } from './lib.mjs';
import { readFileSync } from 'node:fs';
const b = await chromium.launch();
const files = { 'profile.json': PROFILE, 'settings.json': { ...SETTINGS, tier: 5 }, 'tournament.json': JSON.parse(readFileSync('run.json','utf8')), 'scenarios.json': JSON.parse(readFileSync('stars.json','utf8')), 'learn.json': ['aim', 'power', 'follow', 'draw', 'stun', 'side', 'bank', 'kick'] };
const tap = (p, label) => p.locator(`[aria-label^="${label}"]`).first().click();
// Each: the slide and the steps from the Play tab to its screen.
const SHOTS = [
  ['own', async () => {}],
  ['ai', p => tap(p, 'Change match setup')], // the opponents: the Rival and the seven levels
  ['tour', p => p.getByText('Tournament').first().click()],
  ['stars', async p => { await p.getByText('Scenarios').first().click(); await p.getByText('Trick shots').first().click(); }],
  // the grid opens on the cue in use (the Star, a few pieces short); the Banker can level up: its key lit
  ['cues', async p => { await p.getByRole('tab', { name: /^Cues/ }).click(); await p.waitForTimeout(1500); await tap(p, 'Banker,'); }],
  ['career', p => tap(p, 'Map: the Career screen')],
];
for (const [name, steps] of SHOTS) { const p = await open(b, 440, 956, files, 3); await steps(p); await p.waitForTimeout(1500); await p.screenshot({ path: `raw/69/${name}.png` }); await p.close(); }
await b.close();
