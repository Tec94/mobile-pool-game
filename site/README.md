# Waitlist site

One page (`public/`) and one endpoint (`worker.js`, `POST /api/join`) on Cloudflare Workers. Signups go to the D1
database `runout-waitlist`, table `signups` (`schema.sql`). Nothing is emailed.

```bash
npm ci --prefix ..   # the game's packages: the page and the free match (/play) are built from them
npm install
npm run dev      # local page and a local database (first: npx wrangler d1 execute runout-waitlist --local --file schema.sql)
npm run deploy   # first checks the live D1 has the columns the worker writes (stops if not), then builds public/app.js from src/app.js and the game's engine, and public/play (the free match), and deploys
npm run deploy:verify  # after a deploy: runout.win, /play/ and the App Clip file answer 200 (the file as JSON), a bad join a JSON 400
npm run export   # every signup as JSON; or Cloudflare dashboard > D1 > runout-waitlist > signups > Export
```

Saves (no login): `PUT /api/save`, `POST /api/load`, `/api/forget`, `/api/link` and `/api/redeem` keep a player's files under a
random id, in the tables `saves` and `codes`. They are not on the live D1 yet: until `npx wrangler d1 execute runout-waitlist
--remote --file schema.sql` is run (it only makes missing tables; needs Jack's approval), these answer 503 and `/api/join` works as before.

Online profile: `POST /api/profile { id, terms?, band?, name? }` is the owner's profile (made by the first call that
accepts the terms version, `TERMS` in `src/online/protocol.ts`), and `POST /api/player { pid }` what anyone may read: the
public id and the shown name (`src/online/names.ts`, never an under-13 player's typed name). Both follow the saves rules
and answer 503 until the `players` table is on the live D1 (the same `schema.sql` command; needs Jack's approval). Their
tests use `test/d1.mjs`, whose `run()` answers no `meta.changes`: worker code it tests must not read them.

Sign-in (#258, optional): `POST /api/code { email }` emails a 6-digit code (Cloudflare Email Service, the `EMAIL` binding)
and `POST /api/signin { id, provider, token? | email + code, keep? }` checks an Apple or Google ID token (RS256 against the
provider's keys) or that code and answers the id the login belongs to; a login another id holds answers 409 `choose` first,
then `keep: 'login' | 'device'` merges the two ids (the dropped one goes in `merged`, and save, load, link and profile
answer it 410; RevenueCat's transfer moves the unlock, creating the kept customer first when RevenueCat never saw it).
A merge needs `RC_SECRET`: unset, it answers 503. `RC_SECRET=off` skips RevenueCat, for tests and local dev only
(`npx wrangler dev --var RC_SECRET:off`), never in production. 13 and over only: the id's Online band, else
the `band` the app sends (sign-in needs no Online profile). Same saves rules; the tables `logins`,
`email_codes` and `merged` come with the same `schema.sql` command (needs Jack's approval), and until then these answer 503.

Online (groundwork): `GET /api/version` answers the protocol version and the physics golden hashes from `src/online/protocol.ts`;
`POST /api/version` with a hello `{ t: 'hello', v, golden }` answers 200, or 409 and a sentence for the player (update, or
try again later when the app is newer than the server); a hello of another protocol gets the 409 whatever its other fields.
`test/do.mjs` runs a Durable Object in node (storage, alarms, hibernatable WebSockets) for the match server's tests;
`npm test` needs this folder's packages (`npm ci` here) to bundle the Worker.

Gifts and news to every player (`src/account/broadcast.ts`, from app 1.5.2): `GET /api/broadcasts` answers the rows of
`broadcasts` on now, and the game shows each once as a card over Home. No endpoint writes that table. To send one, with
Jack's OK on that very gift: write it as JSON, `node scripts/broadcast.mjs send gift.json` checks it and prints the SQL,
then run that as a file on the live D1. `node scripts/broadcast.mjs end <id>` prints the SQL that ends one early: no phone
shows it 5 minutes later, a card already up can still be claimed, and what is claimed stays. A reward an old app does not know is not shown there until it updates.

Play counts of the iPhone app (`src/account/counts.ts`; off until its `LIVE`): rows in `events` with name `ios`, no id. k =
`load`, `match` (against the AI), `paywall` or `bought`, each at most once a day from a phone; v = days since the phone's first
day, null for a player from before the counts. Only players who said yes are in them. New players, and the share that comes back
the next day, starts a match on day 0, sees the full game offer and buys:

```sql
WITH n AS (SELECT k, v, COUNT(*) c FROM events WHERE name = 'ios' AND bot = 0 AND v >= 0 GROUP BY k, v)
SELECT SUM(c * (k = 'load' AND v = 0)) new, SUM(c * (k = 'load' AND v = 1)) next_day, SUM(c * (k = 'match' AND v = 0)) match_day_0,
  SUM(c * (k = 'paywall' AND v = 0)) paywall_day_0, SUM(c * (k = 'bought')) bought FROM n
```

The tables on the page run `src/physics/engine.ts` of the game. The three starting shots are in `src/presets.mjs`;
`npm test` at the repo root checks that each still pots its ball.

`/shot/<id>` is one shot to make and send on (`shot.mjs` the page, `src/shot.js` its table, `src/shots.mjs` the shots). A link
sent after a made shot carries `?ref=share&n=<tries>`; `n` only changes the words of the preview. After a change to a shot,
draw its preview picture again: `node scripts/shot-pictures.mjs http://localhost:8787` while `npm run dev` runs (needs Playwright).
`scripts/learn-pictures.mjs`, run the same way, draws the pictures of the learn pages that have no shot of their own.

`/play` is the whole game with the free slice (8-ball against Rookie and Regular, the first five lessons), built for the
web by `scripts/demo-web.mjs` (`npm run demo` at the repo root) with React Native for the web and Skia's CanvasKit. Saves
are localStorage keys `runout:<name>` (`demo/fs.js`). With an empty web key in `src/account/keys.ts` the rest stays locked
and the RevenueCat SDK is left out of the bundle; its own headers are in `public/_headers`.
