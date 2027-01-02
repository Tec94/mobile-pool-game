// The waitlist form's answers, apart from the page so a test can run them.

// Joined only when the endpoint says the row is stored: a 200 from anything else (a proxy, an error page) is not a signup.
export const joined = async r => r.ok && (await r.json().catch(() => null))?.ok === true;

// The invisible Turnstile check may still be running: wait for its token, but at most 800 ms, then send without one
// (the endpoint never refuses for a missing token, it stores the row as human 0).
export const token = async (get, ms = 800) => {
  for (const end = performance.now() + ms; ; await new Promise(r => setTimeout(r, 100))) {
    let t = ''; try { t = get(); } catch {} // a widget that throws gives no token: send without one
    if (t || performance.now() >= end) return t || '';
  }
};

// The button says Joining… and is off while run goes, and comes back whatever run does (a throw included).
export const busy = async (btn, label, run) => {
  const idle = label.textContent; btn.disabled = true; label.textContent = 'Joining…';
  try { await run(); } finally { btn.disabled = false; label.textContent = idle; }
};

// The join post, or null when it fails or takes past 10 s (a phone on a bad network): the form then says try again.
export const send = (body, post = fetch) => post('/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(10000) }).catch(() => null);

// What the form says for a status from fetch, or for the error code a plain form post comes back with (?error=).
const SLOW = 'Too many tries right now — wait a minute and try again.', BAD = 'That email does not look right.';
const SAY = { __proto__: null, 429: SLOW, slow: SLOW, 400: BAD, email: BAD, body: BAD }; // no prototype: ?error= is anyone's text
export const say = why => SAY[why] ?? 'That did not go through. Try again.';

// The Share button: the phone's share sheet, or else the link copied (the label says so for 2 s); null when neither
// exists, and the button goes. A closed sheet is no error.
export const sharer = (nav, url, text) => nav.share ? () => nav.share({ title: 'Runout', ...text && { text }, url }).catch(() => {})
  : nav.clipboard?.writeText ? label => { const was = (label.was ??= label.textContent), show = t => { label.textContent = t; setTimeout(() => { label.textContent = was; }, 2000); };
    return nav.clipboard.writeText(url).then(() => show('Link copied'), () => show(url.replace(/^https?:\/\/|\/?\?.*$/g, ''))); } // a refused copy (some in-app browsers) shows the address to type
  : null;

// The ref a signup and every page event carry: the first one this tab saw (kept in sessionStorage), so a visitor who comes from
// Instagram, plays the free match and comes back on ?ref=play still counts as Instagram. now = this page's ?ref=; first = the stored one.
export const firstRef = (first, now) => first || now;
// This page's ?ref=: one over the grammar's 40 characters is other (cut, it could pass as a real Ref). The worker checks the rest.
export const pageRef = v => (v.length > 40 ? 'other' : v);

// Page events (section_view, scroll_depth, cta, demo) for POST /api/e: at most 5 a post (the endpoint keeps no more) with this
// page load's id and the Ref. send resolves true on a 2xx: only then do the events leave the queue, so a refused post (429, 503)
// goes again on the next flush. One post at a time. A page that cannot send holds at most 20. No cookie, nothing kept after the page.
export const tracker = (send, pid, ref) => {
  const q = [];
  let out = false;
  return {
    add: (...e) => { if (q.length < 20) q.push(e); },
    flush: async () => {
      if (out || !q.length) return;
      out = true;
      const e = q.slice(0, 5);
      try { if (await send('/api/e', JSON.stringify({ pid, ref, e }))) q.splice(0, e.length); } catch {} finally { out = false; }
    },
  };
};
