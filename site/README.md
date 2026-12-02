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

The tables on the page run `src/physics/engine.ts` of the game. The three starting shots are in `src/presets.mjs`;
`npm test` at the repo root checks that each still pots its ball.

`/play` is the whole game with the free slice (8-ball against Rookie and Regular, the first five lessons), built for the
web by `scripts/demo-web.mjs` (`npm run demo` at the repo root) with React Native for the web and Skia's CanvasKit. Saves
are localStorage keys `runout:<name>` (`demo/fs.js`). With an empty web key in `src/account/keys.ts` the rest stays locked
and the RevenueCat SDK is left out of the bundle; its own headers are in `public/_headers`.
