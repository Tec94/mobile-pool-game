// The waitlist form's answers, apart from the page so a test can run them.

// Joined only when the endpoint says the row is stored: a 200 from anything else (a proxy, an error page) is not a signup.
export const joined = async r => r.ok && (await r.json().catch(() => null))?.ok === true;
