-- The waitlist. email is stored in lower case and is the key, so a second signup with it only fills an empty name or ref (and a passed check sets human 1).
-- human = Turnstile result: 1 passed, 0 failed (still stored, never refused), NULL not checked, -1 the hidden honeypot field was filled
-- (still stored: a real person can trip it). Only a passed check changes a stored human, to 1.
-- ref = where the visitor came from (?ref= or ?utm_source= on the page link), country = Cloudflare's guess.
-- platform = the phone picked after joining: 'ios', 'android' or NULL (not picked).
CREATE TABLE IF NOT EXISTS signups (email TEXT PRIMARY KEY, name TEXT, ref TEXT, country TEXT, created_at TEXT NOT NULL, human INTEGER, platform TEXT);
-- Added 2026-11-26 to the live DB (run before deploying the worker that writes it):
-- ALTER TABLE signups ADD COLUMN human INTEGER;
-- Added 2026-11-30 to the live DB (run before deploying the worker that writes it):
-- ALTER TABLE signups ADD COLUMN platform TEXT;
