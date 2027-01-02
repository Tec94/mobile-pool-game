// Run: npm test. The brackets checked in full, not sampled: every way the player can go through a cup (a win or a loss in
// each match) for each cup, size, format and game over 20 seeds, and every set of results of a friend cup of 4 to 8 players.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cupPrize, finish, ORDER, results, sideOf, sizeOf, walkover } from '../online/cup.ts';
import { CUPS, endMatch, medalOf, newRun, nextMatch, plays, prize, raceOf, readRun, recordMatch, roundOf, rounds, sides, wins } from './bracket.ts';

const PAY = { xp: 7, coins: 3 }, saved = r => readRun(JSON.stringify(r));
// Every state from run on: the player wins or loses each match at each score a match can end at.
function* walk(run) {
  yield run; const m = nextMatch(run); if (m < 0) return;
  const race = raceOf(run.opts.best);
  for (let l = 0; l < race; l++) for (const won of [true, false]) yield* walk(recordMatch(run, won, won ? [race, l] : [l, race], PAY));
}
test('a cup: every state is saved and read back whole, has a match to play or an end, and pays by how far it went', () => {
  let n = 0;
  for (let cup = 0; cup < CUPS.length; cup++) for (const size of [4, 8]) for (const best of [1, 3, 5]) for (let seed = 1; seed <= (best === 5 ? 3 : 20); seed++) {
    const first = newRun({ cup, size, best, game: seed % 2 ? 8 : 9, callAll: !!(seed % 3), bank: seed % 3 }, seed * 7919);
    for (const run of walk(first)) {
      n++; const m = nextMatch(run), won = wins(run), done = run.state !== 'playing', at = `cup ${cup} size ${size} best ${best} seed ${seed}`;
      assert.deepEqual(saved(run), run, `${at}: a saved run is not read back`);
      assert.equal(m < 0, done, `${at}: a run in play with no match, or one over with one`);
      const known = run.res.map((_, k) => sides(run, k).every(x => x !== null));
      if (done) assert(run.res.every(Boolean), `${at}: a run over with a match not played`);
      else run.res.forEach((r, k) => assert(r || !known[k] || roundOf(run, k) === roundOf(run, m), `${at}: a match of a round before the player's waits`)); // the rest of a round plays out with the player's match
      const played = run.res.filter((r, k) => r && sides(run, k).includes(0)).length, p = done ? prize(run.opts, won) : { xp: 0, coins: 0 };
      assert.deepEqual(run.earned, { xp: PAY.xp * played + p.xp, coins: PAY.coins * played + p.coins }, `${at}: what it earned`);
      assert.equal(run.state === 'champion', won === rounds(size), `${at}: the title`); assert(medalOf(run) === 0 || done, at);
      if (done) { assert.equal(recordMatch(run, true, [9, 9], PAY), run, `${at}: a run over takes a result`); for (let k = 0; k < run.res.length; k++) assert.equal(endMatch(run, k, false, [0, 0], PAY), null, at); }
      else {
        for (let k = 0; k < run.res.length; k++) if (k !== m) assert.equal(endMatch(run, k, true, [1, 0], PAY), null, `${at}: a match that is not the player's ended`);
        const race = raceOf(best); for (let a = 0; a < race; a++) for (let b = 0; b < race; b++) { const live = { ...run, live: { score: [a, b] } }; assert.deepEqual(saved(live), live, `${at}: a live match is not read back`); }
        assert.equal(saved({ ...run, live: { score: [race, 0] } }), null, `${at}: a live match already won`);
      }
      for (const e of run.field) assert(plays(e) <= 6 && plays(e) >= 0, `${at}: a rating past Legend`);
    }
  }
  assert(n > 5000, `${n} states`);
  for (const best of [1, 3, 5]) for (const size of [4, 8]) for (let cup = 0; cup < CUPS.length; cup++) for (let w = 0; w < rounds(size); w++) assert(prize({ cup, size, best }, w).xp < prize({ cup, size, best }, w + 1).xp || !w && size === 8, 'a round more pays more');
});

test('a friend cup: one champion, everyone else out once, a bye or a walkover never a match won', () => {
  let n = 0;
  for (let players = 4; players <= 8; players++) {
    const size = sizeOf(players), games = size - 1;
    for (const wo of [undefined, true]) for (let bits = 0; bits < 2 ** games; bits++) for (let known = 0; known <= games; known++) { // the first `known` matches ended
      const ended = Array.from({ length: games }, (_, m) => (m < known ? { w: bits >> m & 1, ...(wo && m % 2 && { wo }) } : null));
      const byes = results(size, players, []).map(r => !!r?.bye), res = results(size, players, ended.map((r, m) => (byes[m] ? null : r)));
      n++;
      for (let m = 0; m < games; m++) {
        const [a, b] = sideOf(size, res, m); if (m < size / 2) assert(a < players || b < players, 'two byes meet');
        if (res[m] && a !== null && b !== null) assert([a, b][res[m].w] < players, 'a seat with no player goes through');
        if (byes[m]) assert(res[m]?.bye, 'a bye waits');
      }
      if (known < games) continue;
      const f = Array.from({ length: players }, (_, s) => finish(size, res, s));
      assert(f.every(x => x.done), 'a player neither out nor champion'); assert.equal(f.filter(x => x.reached === Math.log2(size)).length, 1, 'one champion');
      assert.equal(f.reduce((s, x) => s + x.won, 0), res.filter(r => !r.bye && !r.wo).length, 'a match won by no one, or by two');
      for (const x of f) { assert(x.won <= x.reached); const p = cupPrize(size, 3, x.won, x.reached); assert(x.won || !p.xp, 'a prize with no match won'); }
    }
    for (const size of [4, 8]) assert.deepEqual([...ORDER[size]].sort((a, b) => a - b), Array.from({ length: size }, (_, i) => i));
  }
  assert(n > 5000, `${n} brackets`);
  // A walkover once due stays due, and goes to the same player, at any later time: two reads of the cup never disagree.
  const T = 1e6, H = 3600_000, times = [0, 1, 14 * 60_000, 15 * 60_000, H, 24 * H - 1, 24 * H, 24 * H + 5 * 60_000 - 1, 24 * H + 5 * 60_000, 99 * H];
  for (const async of [0, 1]) for (const came of [0, 1, 2, 3]) for (const turn of [0, 1]) for (const top of [0, 1]) for (const due of async ? [null, T + 24 * H] : [null]) {
    let was = null; for (const t of times) { const w = walkover({ created: T, came, async, turn, due }, T + t, top); assert(was === null || w === was, 'a walkover changed'); was = w; }
    if (!async) assert.equal(was, came === 1 ? 0 : came === 2 ? 1 : top, 'the one who came goes through');
  }
});
