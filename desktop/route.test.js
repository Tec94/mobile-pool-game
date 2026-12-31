const { test } = require('node:test');
const { equal } = require('node:assert/strict');
const route = require('./route.js');

const CASES = {
  same: ['https://runout.win/', 'https://runout.win/play/?x=1', 'https://runout.win/terms'],
  allow: ['https://pay.google.com/gp/p/ui/pay', 'https://pay.apple.com/x'],
  outside: ['https://example.com/', 'https://accounts.google.com/', 'https://accounts.google.com.evil.test/', 'https://pay.google.com.evil.test/', 'https://pay.google.com:8443/', 'https://runout.win.evil.test/', 'mailto:support@runout.win'],
  deny: ['file:///etc/passwd', 'http://example.com/', 'http://runout.win/', 'http://pay.google.com/', 'javascript:alert(1)', 'about:blank', 'not a url', ''],
};
for (const [want, urls] of Object.entries(CASES)) for (const url of urls) test(`${JSON.stringify(url)}: ${want}`, () => equal(route(url, 'https://runout.win/play/'), want));
