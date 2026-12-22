import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cueRack } from '../../src/progress/cues.ts';

const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const forms = [...page.matchAll(/<form class="join"[\s\S]*?<\/form>/g)].map(m => m[0]);
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].slice(1).map(m => [m[1], m[2] ?? '']));
const input = (form, name) => { const t = form.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`)); return t && attrs(t[0]); };

test('the page has its two waitlist forms', () => assert.equal(forms.length, 2));
// Autofill once filled a field named website for real people, and the endpoint dropped them as bots.
test('each form has a decoy no password manager or autofill fills, hidden from every reader', () => {
  for (const f of forms) {
    assert.equal(input(f, 'website'), null);
    const hp = input(f, 'fax_ext_hp');
    assert.ok(hp, 'decoy is there');
    for (const [k, v] of Object.entries({ autocomplete: 'new-password', tabindex: '-1', 'aria-hidden': 'true', 'data-lpignore': 'true', 'data-1p-ignore': 'true', 'data-bwignore': 'true' })) assert.equal(hp[k], v, k);
    const label = f.match(/<label class="hp" aria-hidden="true">([^<]*)<input[^>]*name="fax_ext_hp"/);
    assert.ok(label, 'the decoy sits in the off-screen hp label'); assert.doesNotMatch(label[1], /web|site|url|fax|phone|mail|name/i);
  }
});
test('the email fields do not capitalise or correct what a phone keyboard types', () => {
  for (const f of forms) { const e = input(f, 'email'); assert.equal(e.autocapitalize, 'none'); assert.equal(e.autocorrect, 'off'); }
});
// The endpoint sends a plain form post back to /?joined=1#join or /?error=…#join: the page must land on the form.
test('the #join of the redirects is the first waitlist form', () => {
  assert.equal([...page.matchAll(/\bid="join"/g)].length, 1);
  assert.match(forms[0], /^<form class="join" id="join"/);
});
test('each form sends the page load id, as a hidden field', () => {
  for (const f of forms) assert.equal(input(f, 'pid')?.type, 'hidden');
});
// Site events: section_view takes only these k (the shared contract with the TryPost repo, test/site-contract.json).
test('the page marks the three contract sections, each once', () => {
  const contract = JSON.parse(readFileSync(new URL('./site-contract.json', import.meta.url), 'utf8'));
  assert.deepEqual([...page.matchAll(/data-section="([^"]*)"/g)].map(m => m[1]), contract.sections);
});

// Buy opens the game on the paywall with the checkout up (src/ui/screens/Paywall.tsx checkoutLink); the App Store badge
// is Apple's own file, linked to the listing.
test('every Buy goes to /play/?checkout, and every App Store badge is the official art linking the listing', () => {
  const buys = [...page.matchAll(/<a class="slab[^"]*\bbuy\b[^"]*" href="([^"]*)"/g)].map(m => m[1]);
  assert.ok(buys.length >= 1); for (const h of buys) assert.equal(h, '/play/?checkout');
  const stores = [...page.matchAll(/<a class="store" href="([^"]*)"><img src="([^"]*)"/g)];
  assert.ok(stores.length >= 2); // the hero's card and the close
  for (const [, href, src] of stores) { assert.match(href, /^https:\/\/apps\.apple\.com\/.*id6833853680$/); assert.equal(src, '/badges/app-store.svg'); }
  assert.match(readFileSync(new URL('../public/badges/app-store.svg', import.meta.url), 'utf8'), /^<svg[^>]*viewBox="0 0 119\.66407 40"/);
});

// The hero leads with the free match: it is what leads to a sale. Buy is only in the close.
const hero = page.match(/<header class="hero"[\s\S]*?<\/header>/)[0];
test('the hero has no Buy, and every Play free now and Play in your browser opens /play/', () => {
  assert.doesNotMatch(hero, /\bbuy\b|checkout|\$4\.99/);
  const plays = [...hero.matchAll(/<a class="([^"]*)" href="([^"]*)">(?:<b>)?(Play free now|Play in your browser)</g)];
  assert.deepEqual(plays.map(m => m[3]).sort(), ['Play free now', 'Play in your browser']); // one card: the gold slab, and on iPhone the browser link
  for (const [, cls, href] of plays) assert.equal(href, '/play/', cls); // app.js counts a[href="/play/"] as cta play
  assert.match(hero, /<a class="slab go gold" href="\/play\/">/);
});
// os.js sets <html data-os> for the hero's CSS: in <head>, a plain script (no async, defer or module), before the stylesheet.
test('os.js runs in <head> before the stylesheet', () => {
  const head = page.slice(0, page.indexOf('</head>'));
  assert.ok(head.includes('<script src="/os.js"></script>'));
  assert.ok(head.indexOf('/os.js') < head.indexOf('/style.css'));
});
// The close: the free match first, Buy second; on iPhone (style.css, data-os) the App Store badge, then the browser game.
test('the close offers the free match first, Buy second, and has the iPhone browser link after the badge', () => {
  const close = page.match(/<section class="[^"]*\blast\b[^"]*"[\s\S]*?<\/section>/)[0];
  assert.match(close, /<a class="slab go gold" href="\/play\/"><b>Play free now<\/b><\/a>\s*<a class="slab go buy" href="\/play\/\?checkout" rel="nofollow">/);
  assert.match(close, /<div class="stores">.*<\/div>\s*<a class="web" href="\/play\/">Play in your browser<\/a>\s*<form class="join"/);
});
// The FAQPage data is the questions on the page, word for word: a search result must not answer differently.
test('the FAQ structured data matches the questions on the page', () => {
  const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(d => d['@type'] === 'FAQPage');
  const txt = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const dl = [...page.match(/<dl>([\s\S]*?)<\/dl>/)[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(m => [txt(m[1]), txt(m[2])]);
  assert.ok(dl.length >= 6);
  assert.deepEqual(ld.mainEntity.map(q => [q.name, q.acceptedAnswer.text]), dl);
});
// The rack draws the cues the app shows (cueRack): the heading and the share text say how many.
test('the number of cues on the page is the number the app shows', () => {
  assert.deepEqual([...page.matchAll(/(\d+) wild cues/g)].map(m => +m[1]), Array(2).fill(cueRack([]).length));
});
