// The waitlist form's answers, apart from the page so a test can run them.

// Joined only when the endpoint says the row is stored: a 200 from anything else (a proxy, an error page) is not a signup.
export const joined = async r => r.ok && (await r.json().catch(() => null))?.ok === true;

// The invisible Turnstile check may still be running: wait for its token, but at most 800 ms, then send without one
// (the endpoint never refuses for a missing token, it stores the row as human 0).
export const token = async (get, ms = 800) => {
  for (const end = performance.now() + ms; ; await new Promise(r => setTimeout(r, 100))) {
    const t = get(); if (t || performance.now() >= end) return t || '';
  }
};
