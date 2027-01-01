// The web game's ask for the Android waitlist: one line on the results of the match that pays a player's first XP, in an
// Android browser only, and not where the results already fill a short phone (GameScreen.tsx). The app is on the iPhone
// alone, so this is where such a player can go next. The line leads to the site's own form (site/public/index.html
// #join); nothing new is stored: the XP is the save's, and joined is the mark the form leaves in this browser.
export const WEB = typeof document !== 'undefined'; // React Native has no document
export const asks = (was: number, xp: number, ua: string, joined: boolean) => was === 0 && xp > 0 && /Android/.test(ua) && !joined;
export const asksAndroid = (was: number, xp: number) => { try { return asks(was, xp, navigator.userAgent, !!localStorage.getItem('joined')); } catch { return false; } }; // storage blocked: no ask, as it would come after every visit's first match
