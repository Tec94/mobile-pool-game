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

-- Saves that follow a player between devices with no login. id = 26 chars Crockford base32 (130 random bits): the bearer
-- secret and the RevenueCat appUserID. rev goes up by one each write. data = a JSON object of the game's files, each its JSON text or null.
CREATE TABLE IF NOT EXISTS saves (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL);
-- One-use link codes (8 chars, same alphabet) that hand an id to a second device. expires_at = ms since 1970; /api/link and /api/redeem delete expired rows.
CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, id TEXT NOT NULL, expires_at INTEGER NOT NULL);
-- saves and codes are not on the live DB yet. Run before the app uses them (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then the save endpoints (save, load, forget, link, redeem) answer 503, and /api/join works as before.
-- To add to the live DB before deploying the worker that writes them (needs Jack's OK, docs/runbooks/phase-1-data.md in the TryPost repo):
-- ALTER TABLE signups ADD COLUMN pid TEXT;
-- and the CREATE TABLE IF NOT EXISTS events and event_days above.

-- Online players (#246). id = the saves id (account.ts), the bearer secret: only its owner sends it, and no answer
-- carries it. pid = the public player id (12 chars, same alphabet), random, shown to others. code = the friend code (8 chars,
-- same alphabet), random, shared by its owner (runout.win/f/<code>): the only id that goes in a URL. name = the typed display
-- name (word-filtered in src/online/names.ts), NULL until picked, and never stored for an under-13 player. band = the age
-- band only (src/online/age.ts BANDS); a known band is kept. terms = the version of the terms accepted (src/online/protocol.ts TERMS).
-- seen = ms since 1970 of the player's last /api/profile or /api/friends call (written at most every 30 s by the list):
-- friends see the player online for 2 minutes after it. muted = 1: reported by REPORTS players (worker.js report), so typed
-- chat is off for good (#252): presets only, and the name stays the generated one.
CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, pid TEXT NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE, name TEXT, band TEXT NOT NULL, terms INTEGER NOT NULL, created_at TEXT NOT NULL, seen INTEGER, muted INTEGER NOT NULL DEFAULT 0);
-- Friends (#247): a friendship is mutual, one row each way (a's list is WHERE a = ?), both written and deleted together.
-- a and b are public ids (players.pid). At most 200 a player (worker.js FRIENDS).
CREATE TABLE IF NOT EXISTS friends (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b));
-- Blocks (#247): pid blocked the player blocked (public ids). Either way round, the two cannot be friends or invite each other,
-- until the blocker adds the blocked player's code: that drops its own block.
CREATE TABLE IF NOT EXISTS blocks (pid TEXT NOT NULL, blocked TEXT NOT NULL, PRIMARY KEY (pid, blocked));
-- Reports (#252): by reported pid (public ids), one row a reporter who played them (an accepted matches row), t = ms since
-- 1970. At REPORTS rows the player's name is
-- cleared and muted set, and their rows go, so the count starts again.
CREATE TABLE IF NOT EXISTS reports (pid TEXT NOT NULL, by TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (pid, by));
-- If players is already on the live DB by then, run before deploying the worker that reads muted (needs Jack's approval):
-- ALTER TABLE players ADD COLUMN muted INTEGER NOT NULL DEFAULT 0;
-- players, friends, blocks and reports are not on the live DB yet. Run before the app uses them (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then /api/profile, /api/player, /api/friends, /api/friend and /api/report answer 503.

-- Optional sign-in (#258). A login is a provider's account: 'apple' or 'google' with the ID token's sub, or 'email' with the
-- address in lower case. id = the saves id it signs in to (the bearer secret). A login maps to one id; an id may have many.
-- token = an Apple login's refresh token (#259, worker.js appleRefresh), a secret kept only to revoke it when the account is
-- deleted (/api/forget); NULL for the others, and when Apple gave none.
CREATE TABLE IF NOT EXISTS logins (provider TEXT NOT NULL, subject TEXT NOT NULL, id TEXT NOT NULL, created_at TEXT NOT NULL, token TEXT, PRIMARY KEY (provider, subject));
CREATE INDEX IF NOT EXISTS logins_id ON logins (id);
-- The emailed 6-digit sign-in code, one per address: hash = SHA-256 hex of "email:code", expires_at = ms since 1970 (10 minutes),
-- tries = wrong codes checked so far (five kill it). A new code replaces hash, expires_at and tries; a sign-in deletes the row.
-- sent_at, sends = the hour the address's codes are counted from (ms) and how many were sent in it (five an hour);
-- day_at, day_sends = the same for the day (ten a day). A send deletes the rows whose sent_at is a day old.
CREATE TABLE IF NOT EXISTS email_codes (email TEXT PRIMARY KEY, hash TEXT NOT NULL, expires_at INTEGER NOT NULL, tries INTEGER NOT NULL, sent_at INTEGER NOT NULL, sends INTEGER NOT NULL, day_at INTEGER NOT NULL, day_sends INTEGER NOT NULL);
-- An id dropped when two accounts became one at sign-in. Its devices get 410 merged from save, load, link, profile and signin
-- (forget still deletes its account, #259),
-- and are asked to sign in; they are never handed the kept id.
CREATE TABLE IF NOT EXISTS merged (id TEXT PRIMARY KEY, at TEXT NOT NULL);
-- logins, email_codes and merged are not on the live DB yet. Run before deploying the worker that reads them (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then /api/code and /api/signin answer 503, and so do save, load, link and profile (they look up merged first).
-- If logins is on the live DB already, run before deploying the worker that reads token (needs Jack's approval); until
-- then /api/forget answers 503, and so does an Apple sign-in once the Apple secrets are set:
-- ALTER TABLE logins ADD COLUMN token TEXT;
-- An id whose account was deleted (#259, /api/forget): a save, profile, push token or sign-in that would make its rows
-- again (a stale device of the player's) answers 410 deleted; the same call with again: true, sent only from the player's
-- own tap, deletes this row and goes on. at = when it was deleted (ISO).
CREATE TABLE IF NOT EXISTS deleted (id TEXT PRIMARY KEY, at TEXT NOT NULL);
-- /api/forget (#259) deletes from every table of this file but the waitlist's, events, merged, deleted and buckets, in one
-- batch, and adds the id to deleted: until each is on the live DB it answers 503 and deletes nothing.
-- deleted is not on the live DB yet: run this file as above before deploying the worker that reads it (needs Jack's
-- approval). Until then forget, signin and push answer 503, and so does a save or profile call that makes a new row.

-- Boards (#257). scores: one row a player a board (worker.js BOARDS), pid the public id. score only goes up; t = minus the
-- ms it was reached, so an earlier score ranks first and the rank order (score, t, pid), all descending, is one index
-- range both ways (around me is two row-value seeks). Global boards hold only what the server replayed (daily: Daily
-- Table days cleared, streak: the longest run of Daily days each cleared on its own day, scen: scenarios cleared); cups
-- and unbeaten are self-reported and shown to friends only.
CREATE TABLE IF NOT EXISTS scores (board TEXT NOT NULL, pid TEXT NOT NULL, score INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (board, pid)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS scores_rank ON scores (board, score, t);
-- Players a board a score, kept by the triggers below in the same transaction as the score: a rank is 1 + the players
-- on higher scores, read from at most one row a score value instead of counting the board. Not for the self-reported
-- boards, whose friends view ranks the friends itself.
CREATE TABLE IF NOT EXISTS buckets (board TEXT NOT NULL, score INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (board, score)) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS scores_in AFTER INSERT ON scores WHEN NEW.board NOT IN ('cups', 'unbeaten') BEGIN
  INSERT INTO buckets (board, score, n) VALUES (NEW.board, NEW.score, 1) ON CONFLICT DO UPDATE SET n = n + 1;
END;
CREATE TRIGGER IF NOT EXISTS scores_up AFTER UPDATE OF score ON scores WHEN NEW.board NOT IN ('cups', 'unbeaten') BEGIN
  UPDATE buckets SET n = n - 1 WHERE board = OLD.board AND score = OLD.score;
  INSERT INTO buckets (board, score, n) VALUES (NEW.board, NEW.score, 1) ON CONFLICT DO UPDATE SET n = n + 1;
END;
CREATE TRIGGER IF NOT EXISTS scores_out AFTER DELETE ON scores WHEN OLD.board NOT IN ('cups', 'unbeaten') BEGIN
  UPDATE buckets SET n = n - 1 WHERE board = OLD.board AND score = OLD.score;
END;
-- The replayed clears behind the global boards: kind 'daily' (key = the day, only taken on its own day) or 'scen' (key =
-- the scenario id). The counts and the streak are worked out from these.
CREATE TABLE IF NOT EXISTS clears (pid TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, PRIMARY KEY (pid, kind, key)) WITHOUT ROWID;
-- A player's UTC offset in minutes, the one a Daily clear's day is checked in, and the ms it was set: it changes at most
-- once a week (worker.js today).
CREATE TABLE IF NOT EXISTS zones (pid TEXT PRIMARY KEY, tz INTEGER NOT NULL, t INTEGER NOT NULL) WITHOUT ROWID;
-- scores, buckets, clears and zones are not on the live DB yet. Run before the app uses them (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then /api/score and /api/board answer 503.

-- Live friend matches (#249). code = the match's id (8 chars, same alphabet as the ids): the match server's name and the
-- only id in its socket's URL. host and guest = public ids (players.pid; '' in a match that its deleted account ended); game 8 or 9; race = frames to win; call_all 1 =
-- call every shot, 0 = call the 8 only; stats = the cues the host picked, 'equal' or 'own' (#253, src/online/protocol.ts
-- statsFor); seed = where the match's racks come from (src/online/replay.ts). An invite until the guest accepts it
-- (accepted = ms since 1970, NULL before): a host has one open invite, a newer one replaces it, and a declined or taken
-- back one is deleted. created = ms since 1970: an open invite older than an hour is no longer shown.
-- winner = the seat that won the match (0 the host, 1 the guest), score = the frames as "host-guest", ended = ms since
-- 1970: written by the match server when the match ends (or by a block, which ends a running turn-by-turn game). A live
-- match both players left for an hour ends with no winner and no score.
-- Turn by turn (#254): async 1 = a friend game played a turn at a time (each turn 24 h, its invite open 24 h); a host's
-- open async invites to other friends stay when a new invite is sent. turn = the seat to play, due = ms since 1970 when
-- that turn runs out: both written at the accept (the host's break) and by the match server at each turn, so the Games
-- list (POST /api/games) reads D1 and wakes no match server; NULL in a live match.
-- Friend cups (#262): cup = the cups row a bracket match belongs to (NULL: any other match), slot = its match of the
-- bracket (src/online/cup.ts), came = the seats that have said hello to the match server (1 the host, 2 the guest, bits),
-- written by the match server: both for a cup match, so a walkover can tell who came, and the host's for any other, so an
-- invite sent again after a lost answer (the host not in yet) is the same match.
-- ranked 1 = made by the ranked queue (#256): its result is rated (ratings below).
CREATE TABLE IF NOT EXISTS matches (code TEXT PRIMARY KEY, host TEXT NOT NULL, guest TEXT NOT NULL, game INTEGER NOT NULL, race INTEGER NOT NULL, call_all INTEGER NOT NULL, stats TEXT NOT NULL DEFAULT 'equal', seed INTEGER NOT NULL, created INTEGER NOT NULL, accepted INTEGER, winner INTEGER, score TEXT, ended INTEGER, async INTEGER NOT NULL DEFAULT 0, turn INTEGER, due INTEGER, ranked INTEGER NOT NULL DEFAULT 0, cup TEXT, slot INTEGER, came INTEGER NOT NULL DEFAULT 0);
-- If matches is made before #262 ships, its cup, slot and came columns come with:
-- ALTER TABLE matches ADD COLUMN cup TEXT;
-- ALTER TABLE matches ADD COLUMN slot INTEGER;
-- ALTER TABLE matches ADD COLUMN came INTEGER NOT NULL DEFAULT 0;
-- One match a slot of a cup: two moves of one bracket at once make it once.
CREATE UNIQUE INDEX IF NOT EXISTS matches_cup ON matches (cup, slot) WHERE cup IS NOT NULL;
-- If matches is made before #253 ships (needs Jack's approval), its stats column comes with:
-- ALTER TABLE matches ADD COLUMN stats TEXT NOT NULL DEFAULT 'equal';
CREATE INDEX IF NOT EXISTS matches_guest ON matches (guest, accepted);
CREATE INDEX IF NOT EXISTS matches_host ON matches (host, accepted);
-- matches is not on the live DB yet (so its #254 columns need no ALTER: IF NOT EXISTS would not add them to a table
-- already there). Run before the app uses it (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then /api/invite and /api/invites answer 503, and the match server refuses every player.

-- Push tokens (#254): a device's Expo push token (ExponentPushToken[...]) for the player with this secret id, ios or
-- android, t = ms since 1970 it was last registered. At most 5 an id (the newest kept); a token Expo answers
-- DeviceNotRegistered for is deleted. /api/forget deletes an id's tokens.
CREATE TABLE IF NOT EXISTS push (token TEXT PRIMARY KEY, id TEXT NOT NULL, platform TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS push_id ON push (id, t);
-- push is not on the live DB yet: run this file as above before deploying the worker that uses it, not only before the
-- app registers tokens. /api/forget and a sign-in that merges two accounts write push in their batches, so until then
-- they answer 503 as /api/push does, and no push is sent.

-- Friend cups (#262, site/worker.js cups): a host and 3 to 7 friends in a bracket the server seeds and moves on.
-- code = the cup's id (8 chars, same alphabet); host = its maker's public id; game, race (frames to win: best of 1, 3,
-- 5 = race 1, 2, 3), call_all and async as a match's; seed = the server's random number that orders players on the same
-- level; created, started, ended = ms since 1970 (started NULL: still taking players, for a day; ended: the final
-- played); size = the bracket's, 4 or 8, set at the start. Its matches are matches rows with cup = code.
CREATE TABLE IF NOT EXISTS cups (code TEXT PRIMARY KEY, host TEXT NOT NULL, game INTEGER NOT NULL, race INTEGER NOT NULL, call_all INTEGER NOT NULL, async INTEGER NOT NULL DEFAULT 0, seed INTEGER NOT NULL, created INTEGER NOT NULL, started INTEGER, size INTEGER, ended INTEGER);
-- A cup's players: pid invited (public id), accepted = ms since 1970 it was taken (the host's at the making; NULL: open),
-- seat = the seed from the start (0 the top one; the open invites go then), quit = 1: left the cup once it began, so
-- each of their matches is lost.
CREATE TABLE IF NOT EXISTS cup_players (cup TEXT NOT NULL, pid TEXT NOT NULL, accepted INTEGER, seat INTEGER, quit INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cup, pid));
CREATE INDEX IF NOT EXISTS cup_players_pid ON cup_players (pid);
-- cups and cup_players are not on the live DB yet, and neither is matches (so its cup, slot and came columns need no
-- ALTER). Run before the app uses them (needs Jack's approval):
-- npx wrangler d1 execute runout-waitlist --remote --file schema.sql   (IF NOT EXISTS: only the missing tables are made)
-- Until then /api/cup and /api/cups answer 503.

-- Ranked (#256). ratings: a player's hidden Glicko-2 rating a game type (src/online/rating.ts: r, rd, vol), written by the
-- match server when a ranked match ends; pts = the season points the visible tier is read from, and season = the season
-- they are for. The weekly cron (worker.js scheduled) rolls a row on to a new season: its pts go into badges, then halve
-- their distance from 1500, and the ranked board's score with them. A player with no row is on START; with no 9-ball
-- row, on their 8-ball row (#264), until their first rated 9-ball game writes one.
CREATE TABLE IF NOT EXISTS ratings (pid TEXT NOT NULL, game INTEGER NOT NULL, r REAL NOT NULL, rd REAL NOT NULL, vol REAL NOT NULL, pts REAL NOT NULL, season INTEGER NOT NULL, PRIMARY KEY (pid, game)) WITHOUT ROWID;
-- A season's badge: the season points a player ended it on (the tier is read from them).
CREATE TABLE IF NOT EXISTS badges (pid TEXT NOT NULL, game INTEGER NOT NULL, season INTEGER NOT NULL, pts REAL NOT NULL, PRIMARY KEY (pid, game, season)) WITHOUT ROWID;
-- The pair rated at a game on a UTC day (a < b, public ids) and the match that was: a pair counts once a day in each game
-- (#264), so a later match of that game that day is played and kept unrated.
CREATE TABLE IF NOT EXISTS rated (a TEXT NOT NULL, b TEXT NOT NULL, game INTEGER NOT NULL, day TEXT NOT NULL, code TEXT NOT NULL, PRIMARY KEY (a, b, game, day)) WITHOUT ROWID;
-- ratings, badges and rated are not on the live DB yet: run this file as above (with matches) before deploying the
-- worker that writes them. Until then a ranked match's result is not written (its alarm tries again every 10 s), the
-- ranked queue refuses every player (down), and the ranked board answers 503.

-- The cost guard (#260): the daily cron's projection of the month's Cloudflare bill, a row for the day it measured up to
-- (worker.js guard). usd = the projection in dollars; alerted = the line an alert email went out for that day (15 or 25),
-- 0 for none. npm run costs (site/scripts/admin.mjs) lists them.
CREATE TABLE IF NOT EXISTS costs (day TEXT PRIMARY KEY, usd REAL NOT NULL, alerted INTEGER NOT NULL) WITHOUT ROWID;

-- Cheat flags (#260). accuracy: a player's ranked shot stats (src/online/accuracy.ts Aim), summed over their ranked
-- matches by the match server when each ends: shots after the break, clean pots, the sum and sum of squares of how far
-- each pot's line passed from the pocket's centre (mm), and the n decision times' sum and sum of squares (s). flagged =
-- ms since 1970 the stats first looked too perfect (accuracy.ts suspect, thresholds from the FLAG_RULE secret), NULL
-- before. Jack reviews them (npm run flags in site/) and may wipe the rating or ban (site/scripts/admin.mjs).
CREATE TABLE IF NOT EXISTS accuracy (pid TEXT PRIMARY KEY, shots INTEGER NOT NULL, pots INTEGER NOT NULL, off REAL NOT NULL, off2 REAL NOT NULL, n INTEGER NOT NULL, t REAL NOT NULL, t2 REAL NOT NULL, flagged INTEGER) WITHOUT ROWID;
-- Bans (#260, site/scripts/admin.mjs ban): kind 'id' with a secret id (saves id: the install's account, the only device
-- identifier kept), or a login's provider ('apple', 'google', 'email') with its subject. A player whose id, or a login of
-- it, is here is refused online play and the boards (worker.js banned). at = ms since 1970.
CREATE TABLE IF NOT EXISTS bans (kind TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (kind, key)) WITHOUT ROWID;
-- costs, accuracy and bans are not on the live DB yet: run this file as above before deploying the worker that writes
-- them. Until then the cron's guard fails (the run is marked failed, the queues keep their state), a ranked result is not
-- written (its alarm tries again every 10 s), and every hello, invite and score answers 503 or down (they look up bans).
-- Account deletion (#259) deletes the accuracy row; a ban outlives it (a deleted account must not undo its ban).

-- Gift codes (Jack 2026-12-07): one-use codes that unlock the full game for Jack and his friends (worker.js gift). hash =
-- SHA-256 hex of the 12-char code (Crockford base32): the codes themselves are kept nowhere (site/scripts/gifts.mjs makes
-- them and prints them once). id = the account (saves id, RevenueCat's app user id) that spent it, NULL while unspent;
-- used_at = when (ISO). A spent code is granted again only to its own id. Account deletion (#259) deletes its rows.
CREATE TABLE IF NOT EXISTS gifts (hash TEXT PRIMARY KEY, id TEXT, used_at TEXT) WITHOUT ROWID;
-- gifts is not on the live DB yet: run this file as above (needs Jack's OK), then the SQL gifts.mjs wrote. Until then
-- /api/gift answers 503 and /api/forget answers 503.

-- In-game feedback (2026-12-17, worker.js feedback, src/ui/FeedbackPage.tsx): ts ISO; mood 0 not great, 1 OK, 2 love it, or
-- NULL; note up to 1,000 characters or NULL; at = where it was sent from (results | settings | news); mode = the match it
-- follows (game, opponent, won or lost; NULL from Settings); v = app version; os =
-- ios | android | web; level = the player's level; country = Cloudflare's guess. No player id: a note is not tied to an
-- account (PRIVACY.md). Read with `npm run feedback` in site/.
CREATE TABLE IF NOT EXISTS feedback (ts TEXT NOT NULL, mood INTEGER, note TEXT, at TEXT, mode TEXT, v TEXT, os TEXT, level INTEGER, country TEXT);
-- feedback is on the live DB since 2026-12-17 (Jack's OK); npm run deploy's predeploy checks it is there.

-- Gifts and news to every player (2027-01-02, src/account/broadcast.ts, worker.js broadcasts). id = its slug, kept in the
-- saves of the players who claimed it, so one never used again; title, text = plain words; loot = JSON, its rewards (at
-- most 3, [] for news); starts, ends = ms since 1970. Rows are written only by the SQL of site/scripts/broadcast.mjs, each
-- with Jack's OK: no endpoint writes here. Ended early = ends set to that moment. The CHECK: one row the worker can't
-- parse would hide them all.
CREATE TABLE IF NOT EXISTS broadcasts (id TEXT PRIMARY KEY, title TEXT NOT NULL, text TEXT NOT NULL, loot TEXT NOT NULL CHECK (json_valid(loot)), starts INTEGER NOT NULL, ends INTEGER NOT NULL) WITHOUT ROWID;
-- broadcasts is not on the live DB yet: run this file as above (needs Jack's OK) before deploying the worker that reads
-- it; npm run deploy's predeploy refuses until it is there.

-- The Workshop's Shelf (docs/workshop-release-2.md, worker.js shelf). tables: one row a posted table. id = 12 chars, the
-- alphabet of the player ids: the id in a link (runout.win/t/<id>). pid = the maker's public id. code = the table code with
-- its proof (src/workshop/format.ts); hash = SHA-256 hex of the code without the proof, so one row for one layout and goal.
-- a, b = the two words of the name (0 to 31, src/workshop/names.ts); par = the strokes of the proof; rules = the number of
-- the Shelf rules the maker agreed to (src/online/protocol.ts RULES); t = ms since 1970 it was posted. state = 0 waits for a
-- look, 1 shown, 2 removed by staff (the row stays, so its hash stays taken). flag = 0 no report, 1 an open report, 2 judged
-- after a report; ft = ms since 1970 of the open report, 0 when there is none.
CREATE TABLE IF NOT EXISTS tables (id TEXT PRIMARY KEY, pid TEXT NOT NULL, code TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, a INTEGER NOT NULL, b INTEGER NOT NULL, par INTEGER NOT NULL, rules INTEGER NOT NULL, t INTEGER NOT NULL, state INTEGER NOT NULL, flag INTEGER NOT NULL, ft INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS tables_pid ON tables (pid);
-- Reports of a table: id = the table, by = the reporter's public id, t = ms since 1970. A report from a caller with no
-- profile stores no row.
CREATE TABLE IF NOT EXISTS table_reports (id TEXT NOT NULL, by TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (id, by));
-- tables and table_reports are not on the live DB yet: run this file as above (needs Jack's OK) before deploying the worker
-- that reads them; npm run deploy's predeploy refuses until they are there. Without them the Shelf, /api/forget and a
-- sign-in that merges two accounts answer 503, and the daily cron fails.
