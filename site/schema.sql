-- The waitlist. email is stored in lower case and is the key, so a second signup with it only fills an empty name or ref (and a passed check sets human 1).
-- human = Turnstile result: 1 passed, 0 failed (still stored, never refused), NULL not checked, -1 the hidden honeypot field was filled
-- (still stored: a real person can trip it). Only a passed check changes a stored human, to 1.
-- ref = where the visitor came from (?ref= or ?utm_source= on the page link), country = Cloudflare's guess. A tab that saw more
-- than one ref joins them with + (first one first: ig+play), so count sources by the first token, not by equality.
-- platform = the phone picked after joining: 'ios', 'android' or NULL (not picked). device = ios, android or other from the User-Agent of the first post.
CREATE TABLE IF NOT EXISTS signups (email TEXT PRIMARY KEY, name TEXT, ref TEXT, country TEXT, created_at TEXT NOT NULL, human INTEGER, platform TEXT, device TEXT);
-- Added 2026-11-26 to the live DB (run before deploying the worker that writes it):
-- ALTER TABLE signups ADD COLUMN human INTEGER;
-- Added 2026-11-30 to the live DB (run before deploying the worker that writes it):
-- ALTER TABLE signups ADD COLUMN platform TEXT;
-- ALTER TABLE signups ADD COLUMN device TEXT;

-- Saves that follow a player between devices with no login. id = 26 chars Crockford base32 (130 random bits): the bearer
-- secret and the RevenueCat appUserID. rev goes up by one each write. data = a JSON object of the game's files, each its JSON text or null.
CREATE TABLE IF NOT EXISTS saves (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL);
-- One-use link codes (8 chars, same alphabet) that hand an id to a second device. expires_at = ms since 1970; /api/link and /api/redeem delete expired rows.
CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, id TEXT NOT NULL, expires_at INTEGER NOT NULL);
-- saves and codes are not on the live DB yet. Run before the app uses them (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then the save endpoints (save, load, forget, link, redeem) answer 503, and /api/join works as before.
