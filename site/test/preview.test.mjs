// What a chat app reads when someone pastes a runout.win link: the tags in the HTML, no script run and no refresh followed
// (Apple TN3156, Meta's and Discord's link preview docs, read 2027-01-01).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../worker.js';
import { SHOTS } from '../src/shots.mjs';

const at = f => new URL(`../public/${f}`, import.meta.url);
const meta = html => Object.fromEntries([...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)">/g)].map(m => [m[1], m[2]]));
// The size a picture's own bytes give: a PNG's header, or a JPEG's frame segment.
const size = f => {
  const b = readFileSync(at(f)); let i = 2;
  if (f.endsWith('.jpg')) { while (b[i + 1] !== 0xc0 && b[i + 1] !== 0xc2) i += 2 + b.readUInt16BE(i + 2); return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)].map(String); }
  return [b.readUInt32BE(16), b.readUInt32BE(20)].map(String);
};
const link = async path => (await worker.fetch(new Request(`https://runout.win${path}`), {})).text();
const PAGES = {
  '/': () => readFileSync(at('index.html'), 'utf8'),
  '/play/': () => readFileSync(new URL('../../demo/index.html', import.meta.url), 'utf8'),
  '/f/AB12CD34': () => link('/f/AB12CD34'), '/t/0123456789AB': () => link('/t/0123456789AB'), '/t': () => link('/t'),
  ...Object.fromEntries(SHOTS.map(s => [`/shot/${s.id}`, () => link(`/shot/${s.id}`)])), '/shot/bank?n=3': () => link('/shot/bank?ref=share&n=3'),
  ...Object.fromEntries(readdirSync(at('learn')).filter(f => f.endsWith('.html')).map(f => [`/learn/${f === 'index.html' ? '' : f.slice(0, -5)}`, () => readFileSync(at(`learn/${f}`), 'utf8')])),
};

for (const [path, html] of Object.entries(PAGES)) test(`${path} has a whole link preview`, async () => {
  const page = await html(), m = meta(page), file = m['og:image']?.match(/^https:\/\/runout\.win\/(.+\.(?:png|jpg))$/)?.[1];
  assert.ok(m['og:title'], 'a title'); assert.ok(m['og:description'], 'a description');
  assert.equal(m['og:url'], `https://runout.win${path}`); assert.match(m['og:type'], /^(website|article)$/); assert.equal(m['og:site_name'], 'Runout');
  assert.ok(file, 'a picture'); assert.ok(m['og:image:alt'], 'the picture in words');
  assert.deepEqual([m['og:image:width'], m['og:image:height']], size(file), 'the size of the picture itself');
  assert.ok(readFileSync(at(file)).length < 600e3, 'under 600 KB: WhatsApp drops a bigger one');
  assert.equal(m['twitter:card'], 'summary_large_image'); assert.match(page, /<link rel="apple-touch-icon" href="\/icon\.png">/);
});

test('every learn page shows the picture that its link shows', () => {
  for (const f of readdirSync(at('learn')).filter(f => f.endsWith('.html') && f !== 'index.html')) { const html = readFileSync(at(`learn/${f}`), 'utf8'); assert.ok(html.includes(`<img src="${meta(html)['og:image'].slice('https://runout.win'.length)}" width="1200" height="630" alt="${meta(html)['og:image:alt']}"`), f); }
});

test('a shared link opens the web game counted as share, and the reel link /t does not', async () => {
  for (const [path, to] of [['/f/AB12CD34', '/play/?f=AB12CD34&amp;ref=share'], ['/t/0123456789AB', '/play/?t=0123456789AB&amp;ref=share'], ['/t', '/play/?t=new']]) {
    const html = await link(path);
    assert.ok(html.includes(`<meta http-equiv="refresh" content="0; url=${to}">`), path); assert.ok(html.includes(`<a href="${to}">`), path);
  }
});

test('a mistyped friend or table link gets the 404 page, not an empty answer', async () => {
  const ASSETS = { fetch: async () => new Response('the 404 page', { status: 404 }) };
  for (const path of ['/f/nope', '/t/nope']) { const r = await worker.fetch(new Request(`https://runout.win${path}`), { ASSETS }); assert.equal(r.status, 404); assert.equal(await r.text(), 'the 404 page', path); }
});
