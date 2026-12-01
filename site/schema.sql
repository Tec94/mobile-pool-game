-- The waitlist. email is stored in lower case and is the key, so a second signup with it only fills an empty name or ref (and a passed check sets human 1).
-- human = Turnstile result: 1 passed, 0 failed (still stored, never refused), NULL not checked, -1 the hidden honeypot field was filled
-- (still stored: a real person can trip it). Only a passed check changes a stored human, to 1.
-- ref = where the visitor came from (?ref= or ?utm_source= on the page link), country = Cloudflare's guess. A tab that saw more
-- than one ref joins them with + (first one first: ig+play), so count sources by the first token, not by equality.
-- platform = the phone picked after joining: 'ios', 'android' or NULL (not picked). device = ios, android or other from the User-Agent of the first post.
-- Since 2026-12: ref follows the grammar in worker.js (refOf), anything else is stored as 'other'. pid = the page-load id (a UUID) of the
-- first signup, to join it to its events; never changed after.
CREATE TABLE IF NOT EXISTS signups (email TEXT PRIMARY KEY, name TEXT, ref TEXT, country TEXT, created_at TEXT NOT NULL, human INTEGER, platform TEXT, device TEXT, pid TEXT);
-- Site events (worker.js): page_view and signup from the worker, section_view, scroll_depth, cta and demo from the page. No cookie, no
-- stored visitor id: pid lives only as long as one page load. ts = ISO time (UTC), bot = 1 for a known-bot User-Agent. No indexes.
CREATE TABLE IF NOT EXISTS events (ts TEXT NOT NULL, pid TEXT, name TEXT NOT NULL, k TEXT, v, ref TEXT, country TEXT, bot INTEGER NOT NULL);
-- Event rows written per UTC day (D1's quota day), this row's own write included. The worker refuses events past 40,000.
CREATE TABLE IF NOT EXISTS event_days (day TEXT PRIMARY KEY, rows INTEGER NOT NULL);
-- Added 2026-11-26 to the live DB (run before deploying the worker that writes it):
-- ALTER TABLE signups ADD COLUMN human INTEGER;
-- Added 2026-11-30 to the live DB (run before deploying the worker that writes it):
-- ALTER TABLE signups ADD COLUMN platform TEXT;
-- ALTER TABLE signups ADD COLUMN device TEXT;
-- To add to the live DB before deploying the worker that writes them (needs Jack's OK, docs/runbooks/phase-1-data.md in the TryPost repo):
-- ALTER TABLE signups ADD COLUMN pid TEXT;
-- and the CREATE TABLE IF NOT EXISTS events and event_days above.
