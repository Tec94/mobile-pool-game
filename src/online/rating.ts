// Ranked (#256): the hidden Glicko-2 rating, one a game type, updated after each rated game (one game = one rating
// period, as Lichess's instant updates); the visible tier, from season points that follow the rating; the seasons.
// Pure: site/worker.js rates a ranked match's result with it, and the app shows tiers with it.
// shortcut: no RD growth while a player is away (Lichess grows it by the days between games); add it when returning
// players' ratings look stuck.
export interface Rating { r: number; rd: number; vol: number }
export const START: Rating = { r: 1500, rd: 350, vol: 0.06 };
const K = 173.7178, TAU = 0.5, EPS = 1e-6;

// Glickman, Example of the Glicko-2 system (glicko.net/glicko/glicko2.pdf): my rating after the games of one period,
// each the opponent's rating and my score (1 win, 0 loss).
export function glicko(me: Rating, games: [Rating, number][]): Rating {
  const mu = (me.r - 1500) / K, phi = me.rd / K, a = Math.log(me.vol ** 2);
  const g = (p: number) => 1 / Math.sqrt(1 + 3 * p ** 2 / Math.PI ** 2);
  const each = games.map(([o, s]) => { const gj = g(o.rd / K), e = 1 / (1 + Math.exp(-gj * (mu - (o.r - 1500) / K))); return { gj, e, s }; });
  const v = 1 / each.reduce((n, { gj, e }) => n + gj ** 2 * e * (1 - e), 0), sum = each.reduce((n, { gj, e, s }) => n + gj * (s - e), 0), delta = v * sum;
  // Step 5: the new volatility, by the Illinois algorithm.
  const f = (x: number) => Math.exp(x) * (delta ** 2 - phi ** 2 - v - Math.exp(x)) / (2 * (phi ** 2 + v + Math.exp(x)) ** 2) - (x - a) / TAU ** 2;
  let A = a, B: number;
  if (delta ** 2 > phi ** 2 + v) B = Math.log(delta ** 2 - phi ** 2 - v);
  else { let k = 1; while (f(a - k * TAU) < 0) k++; B = a - k * TAU; }
  let fA = f(A), fB = f(B);
  while (Math.abs(B - A) > EPS) {
    const C = A + (A - B) * fA / (fB - fA), fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C; fB = fC;
  }
  const vol = Math.exp(A / 2), pre = Math.sqrt(phi ** 2 + vol ** 2), phi2 = 1 / Math.sqrt(1 / pre ** 2 + 1 / v);
  return { r: 1500 + K * (mu + phi2 ** 2 * sum), rd: K * phi2, vol };
}

// The visible tier: the band of the season points (from 1500, as the rating). A new player is Silver.
const TIERS: [string, number][] = [['Bronze', -Infinity], ['Silver', 1400], ['Gold', 1550], ['Platinum', 1700], ['Diamond', 1850], ['Master', 2000]];
export const tierOf = (pts: number) => TIERS.findLast(([, from]) => pts >= from)![0];
// Season points after a rated game whose rating went from was to now: the same change, and on a change toward the
// rating, half the gap still left, so a player reset below it climbs back in a few wins (a loss never lifts them).
export function follow(pts: number, was: number, now: number) {
  const d = now - was, gap = now - (pts + d);
  return pts + d + (Math.sign(gap) === Math.sign(d) ? gap / 2 : 0);
}
// Seasons are SEASON_WEEKS long from Monday 2026-12-07 00:00 UTC (season 1), so each turns at the weekly cron. A game
// before then is in season 1: there is no season 0 for the cron to roll over.
const SEASON_WEEKS = 10;
export const seasonOf = (ms: number) => Math.max(1, Math.floor((ms - Date.UTC(2026, 11, 7)) / (SEASON_WEEKS * 7 * 864e5)) + 1);
// The points stay hidden behind the tier (#256, story 43): a player sees how far through their tier they are, in whole
// per cent (floored: 100% is the next tier), never the points. Master has no top, so none.
// shortcut: Bronze counts from 1250 (one band of 150 below Silver), 0% under that; give it a floor of its own if Bronze
// players ask what their 0% means.
export function inTier(pts: number) {
  const k = TIERS.findLastIndex(([, from]) => pts >= from), top = TIERS[k + 1]?.[1];
  if (top === undefined) return null;
  const from = k ? TIERS[k][1] : top - 150;
  return Math.max(0, Math.floor((100 * (pts - from)) / (top - from)));
}
// Season points as the app shows them: the tier and how far through it ("Gold · 41%").
export const shownPts = (pts: number) => { const p = inTier(pts); return p === null ? tierOf(pts) : `${tierOf(pts)} · ${p}%`; };
// A ranked result for the player in seat (from = their points as the match began; rated = match.ts Net rated): the tier
// and the change through it, or a promotion or a demotion. game: unrated says whose pair cap it was (#264).
export function ratedLine(from: number, rated: [number, number] | false | null, seat: number, game: 8 | 9) {
  if (rated === null) return 'Rating the match…';
  if (!rated) return `Not rated: you two had a rated ${game}-ball match today.`;
  const to = rated[seat], tier = tierOf(to);
  if (tier !== tierOf(from)) return `${to > from ? 'Promoted to' : 'Down to'} ${shownPts(to)}`;
  const was = inTier(from), now = inTier(to);
  const sign = to < from ? '−' : '+'; // from the points: a loss under 1% still reads as a loss
  if (was === null || now === null) return `${tier} (${sign === '−' ? 'down' : 'up'})`;
  return `${shownPts(to)} (${sign}${Math.abs(now - was)}%)`;
}
