import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SHOTS } from '../src/shots.mjs';

const pub = new URL('../public/', import.meta.url);
const read = f => readFileSync(new URL(f, pub), 'utf8');
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
// Every page in public/ is served at its canonical (Cloudflare drops .html and index.html) and listed in the sitemap.
const pages = readdirSync(pub, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.html') && f !== '404.html'); // Windows lists learn\8-ball-rules.html

test('every page has one canonical, at the path it is served from, and the sitemap lists it', () => {
  for (const f of pages) {
    const path = '/' + f.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
    const canon = [...read(f).matchAll(/<link rel="canonical" href="([^"]*)">/g)].map(m => m[1]);
    assert.deepEqual(canon, [`https://runout.win${path}`], f);
    assert.ok(locs.includes(canon[0]), `${f} is not in sitemap.xml`);
  }
});
test('the sitemap lists the free match and the shots, has no duplicates, and robots.txt points at it', () => {
  assert.ok(locs.includes('https://runout.win/play/'));
  assert.deepEqual(locs.filter(l => l.includes('/shot/')), SHOTS.map(s => `https://runout.win/shot/${s.id}`));
  assert.equal(new Set(locs).size, locs.length);
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/runout\.win\/sitemap\.xml$/m);
});
test('every page has a title and a description of at most 160 characters', () => {
  for (const f of pages) {
    const page = read(f), d = page.match(/<meta name="description" content="([^"]*)">/);
    assert.match(page, /<title>[^<]+<\/title>/, f);
    assert.ok(d && d[1].length <= 160, `${f}: description missing or over 160 characters`);
  }
});
test('the account deletion page (#259, Google Play\'s deletion link) is at runout.win/delete, in the sitemap, linked from Support', () => {
  assert.ok(pages.includes('delete.html'));
  assert.ok(locs.includes('https://runout.win/delete'));
  assert.match(read('support.html'), /<a href="\/delete">/);
});
test('an address with no file gets a page with a way on, kept out of search', () => {
  assert.match(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'), /"not_found_handling": "404-page"/);
  const page = read('404.html'); assert.match(page, /href="\/play\/"/); assert.match(page, /href="\/"/); assert.match(page, /name="robots" content="noindex"/);
});
