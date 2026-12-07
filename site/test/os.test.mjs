import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// public/os.js as the browser runs it: a plain script against a fake navigator. Returns <html data-os>, or undefined.
const src = readFileSync(new URL('../public/os.js', import.meta.url), 'utf8');
const os = (userAgent, maxTouchPoints = 0) => { const dataset = {}; runInNewContext(src, { navigator: { userAgent, maxTouchPoints }, document: { documentElement: { dataset } } }); return dataset.os; };

test('iPhone, iPod and an iPad that says iPad are ios, Instagram in-app browser included', () => {
  assert.equal(os('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0', 5), 'ios');
  assert.equal(os('Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15', 5), 'ios');
  assert.equal(os('Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X) AppleWebKit/605.1.15', 5), 'ios');
});
test('iPadOS says Macintosh: with a touch screen it is ios, a Mac without one is not', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
  assert.equal(os(mac, 5), 'ios');
  assert.equal(os(mac, 0), undefined);
});
test('Android phones are android, Instagram in-app browser included', () => {
  assert.equal(os('Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 350.0.0.0 Android', 5), 'android');
});
test('a computer gets no data-os: the hero shows its default buttons', () => {
  assert.equal(os('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'), undefined);
  assert.equal(os('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0', 10), undefined);
});
