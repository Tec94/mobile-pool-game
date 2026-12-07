import { chromium, open, PROFILE, SETTINGS } from './lib.mjs';
import { readFileSync } from 'node:fs';
const b = await chromium.launch();
const files = { 'profile.json': PROFILE, 'settings.json': { ...SETTINGS, tier: 5 }, 'tournament.json': JSON.parse(readFileSync('run.json','utf8')), 'scenarios.json': JSON.parse(readFileSync('stars.json','utf8')), 'learn.json': ['aim', 'power', 'follow', 'draw', 'stun', 'side', 'bank', 'kick'] };
const draw = JSON.parse(readFileSync('lessons.json', 'utf8')).find(l => l.id === 'draw');
for (const [size, w, h] of [['69', 440, 956], ['63', 402, 874]])
  for (const [name, tile] of [['own', null], ['tour', 'Tournament'], ['cues', 'Cues'], ['stars', 'Scenarios'], ['learn', 'Learn']]) {
    const p = await open(b, w, h, files, 3);
    if (tile) { await p.getByText(tile, { exact: false }).first().click(); await p.waitForTimeout(1500); }
    if (name === 'own') { await p.getByText('Tournament').first().click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: /back/i }).first().click(); await p.waitForTimeout(1200);
      await p.mouse.move(w / 2, h * 0.75); await p.mouse.wheel(0, size === '69' ? 80 : 120); await p.waitForTimeout(800); } // scroll so the bottom tiles show whole
    if (name === 'cues') { await p.mouse.move(w / 2, h * 0.3); await p.mouse.wheel(0, -3000); await p.waitForTimeout(800); } // the grid opens on the cue in use: up to the first twelve
    if (name === 'learn') { // the Draw lesson after its demo, lined up on its reference shot
      await p.getByText(draw.title.split(':')[0], { exact: true }).first().click();
      await p.getByText('Try it').click({ timeout: 20000 }); await p.waitForTimeout(1500);
      await p.evaluate(r => { const g = globalThis.__g; g.shot.set({ aim: r.ang, power: r.power }); g.tip.set(r.tip); g.dirty(); }, draw.ref); await p.waitForTimeout(800);
    }
    await p.screenshot({ path: `raw/${size}/${name}.png` }); await p.close();
  }
await b.close();
