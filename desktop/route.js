// Where an address the page opens or goes to belongs. main.js acts on the answer.
// Windows that stay in the app, because each hands its result back to the checkout that opened it.
const POPUPS = new Set([
  'pay.google.com', // the checkout's Google Pay button (Stripe's wallets are always shown, src/account/device.ts)
  'pay.apple.com', // the checkout's Apple Pay button: the code to scan with an iPhone
]);

// same = the game's own site, allow = a popup in the app, outside = the player's browser or mail app, deny = nowhere.
module.exports = function route(url, start) {
  if (!URL.canParse(url)) return 'deny';
  const u = new URL(url);
  if (u.origin === new URL(start).origin) return 'same';
  if (u.protocol === 'https:' && POPUPS.has(u.host)) return 'allow';
  return u.protocol === 'https:' || u.protocol === 'mailto:' ? 'outside' : 'deny'; // mailto: the support address in Settings
};
