// Run: npm test   (what the match HUD shows for a rules State: the player plates, the 9-ball strip and the banner)
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { newGame, newRec, judge, setCall, timeUp } from '../rules/rules.ts';
import { banner, briefScore, cause, clockText, dayRoom, does, AIM_LINE, FIRST_SHOT, firstShot, fresh, lostNote, noteKey, plates, spoken, strip, told, toShoot, warns } from './hud.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const rec = (first, pots = [], more = {}) => ({ ...newRec(), first, pots: pots.map(([id, pocket = 0]) => ({ id, pocket })), railAfter: true, crossed: true, ...more });
const play8 = (more = {}) => ({ ...newGame(8, 0, false), phase: 'play', hand: false, ...more });

{ // a side's name with its verb: "You" takes the plain form (#329 QA r1: "You wins the frame", "You breaks")
  eq([does('You', 'win'), does('Dez', 'win'), does('You', 'break'), does('Player 1', 'break')], ['You win', 'Dez wins', 'You break', 'Player 1 breaks']);
  ok('a name and its verb agree');
}
{ // 8-ball plates
  let [a, b] = plates(newGame(8));
  eq([a.name, a.on, a.text, b.on, b.text, a.pips], ['Player 1', true, 'To break', false, 'Open table', []], 'the breaker\'s plate says To break, the other Open table');
  eq(plates(newGame(8), ['Ann', 'Bob']).map(q => [q.name, q.label]), [['Ann', 'Ann, to shoot, To break'], ['Bob', 'Bob, Open table']], 'pass and play names go on the plates');
  [a, b] = plates(play8({ turn: 1 }));
  eq([a.on, a.text, b.on, b.text], [false, 'Open table', true, 'Open table'], 'after the break both plates say Open table, the turn moved');
  const s = play8({ solids: 1, balls: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] }); // player 2 has solids; the 3 is down
  [a, b] = plates(s);
  eq(b.pips.map(p => p.id), [1, 2, 3, 4, 5, 6, 7], 'solids show balls 1 to 7');
  eq(b.pips.filter(p => p.gone).map(p => p.id), [3], 'a potted ball\'s pip goes hollow');
  eq([a.pips.map(p => p.id), a.text], [[9, 10, 11, 12, 13, 14, 15], ''], 'the other player has stripes, no text');
  eq(b.label, 'Player 2, solids, 6 left', 'the plate reads out the group and what is left');
  [a, b] = plates(play8({ solids: 0, balls: [8, 9, 10] }));
  eq([a.pips, a.text, a.label], [[{ id: 8, gone: false }], 'On the 8', 'Player 1, to shoot, On the 8'], 'a cleared group shows a single 8 pip, On the 8');
  eq(b.pips.length, 7, 'the opponent still has stripes');
  ok('8-ball plates');
}
{ // the three-fouls counter (8-ball, Dez's bent rule, #329): fouls in a row on each plate, read out with the warning at two
  let [a, b] = plates(play8({ turn: 1 }), undefined, [1, 0]);
  eq([a.fouls, a.text, a.warn, a.label, b.fouls, b.label], [1, 'Open table', false, 'Player 1, Open table, 1 foul in a row', 0, 'Player 2, to shoot, Open table'], 'one foul in a row: counted');
  [a, b] = plates(play8({ solids: 0, balls: [1, 2, 9, 10] }), undefined, [0, 2]);
  eq([a.fouls, b.fouls, b.pips.length, b.label], [0, 2, 7, 'Player 2, stripes, 2 left, 2 fouls in a row, the next loses the rack'], 'two in a row: the warning, beside the pips');
  eq(plates(play8({ turn: 1 })).map(q => q.fouls), [0, 0], 'no counter off the rule');
  ok('three-fouls counter');
}
{ // the ruling that sets the groups names the player whose they are
  const say = (note, solids, turn, names, novice, seat = names[0] === 'You' ? 0 : -1) => banner(play8({ note, solids, turn }), false, 'x', false, '', false, false, names, novice, false, seat).note, you = ['You', 'Rookie'];
  eq([say('Solids.', 0, 0, you), say('Stripes.', 1, 0, you)], ['Solids are yours.', 'Stripes are yours.'], 'the player potted');
  eq([say('Solids.', 1, 1, you), say('Stripes.', 0, 1, you)], ['Stripes are yours.', 'Solids are yours.'], 'the computer potted: still from the player\'s side');
  eq([say('Solids.', 0, 0, you, true), say('Stripes.', 1, 0, you, true)], ['Solids are yours: the full-colour balls.', 'Stripes are yours: the banded balls.'], 'a player with no XP is told which balls those are');
  eq([say('Solids.', 0, 0, ['Ann', 'Bob'], true), say('Stripes.', 0, 1, ['Ann', 'Bob'])], ['Ann has solids.', 'Bob has stripes.'], 'pass and play: the player who potted is named');
  eq([say('Solids.', 0, 0, ['You', 'Bob'], false, 1), say('Solids.', 1, 1, ['You', 'Bob'], false, 1)], ['Stripes are yours.', 'Solids are yours.'], 'online against a player named You: the seat tells whose they are, not the name');
  eq(say('No pot: the turn passes.', 0, 1, you), 'No pot: the turn passes.', 'any other ruling as it is');
  ok('whose balls');
}
{ // a ball that fell in the shot in play: its pip goes hollow at once, and nothing else moves before the ruling
  const s = play8({ solids: 0, balls: [3, 8, 9, 10], turn: 0 }), now = plates(s, undefined, undefined, [3, 9]), was = plates(s), nine = { ...newGame(9), phase: 'play', balls: [3, 5, 9] };
  eq(now.map(p => p.pips.filter(q => !q.gone).map(q => q.id)), [[], [10]], 'the 3 and the 9 are hollow');
  eq(now.map(p => [p.on, p.text, p.pips.length]), was.map(p => [p.on, p.text, p.pips.length]), 'the last ball of a group does not put its player on the 8 yet');
  eq(now.map(p => p.label), was.map(p => p.label), 'the plate read aloud waits for the ruling: VoiceOver says a label that changes');
  eq(strip(nine, [3]).map(q => [q.gone, q.next]), strip(nine).map(q => [q.gone || q.id === 3, q.next]), '9-ball: the 3 is hollow, and still marked as the ball to hit');
  eq(strip(nine, [3, 9]).filter(q => q.gone).map(q => q.id), [1, 2, 3, 4, 6, 7, 8], 'the 9 stays full until the ruling: after a foul or a push out it is spotted');
  ok('pips of the shot in play');
}
{ // 9-ball plates and strip
  const s = { ...newGame(9), phase: 'play', balls: [2, 4, 5, 6, 7, 8, 9], fouls: [0, 2], turn: 1 };
  const [a, b] = plates(s);
  eq([a.text, a.warn, a.pips, b.text, b.warn, b.on], ['', false, [], '2 fouls · next loses', true, true], 'two fouls warn, no pips in 9-ball');
  const t = strip(s);
  eq(t.map(p => p.id), [1, 2, 3, 4, 5, 6, 7, 8, 9], 'nine pips 1 to 9');
  eq(t.filter(p => p.gone).map(p => p.id), [1, 3], 'potted balls are hollow');
  eq(t.filter(p => p.next).map(p => p.id), [2], 'the lowest ball on the table is the one to hit');
  eq(strip(newGame(8)), [], 'no strip in 8-ball');
  eq(plates({ ...s, fouls: [1, 0] })[0].text, '', 'one foul is no warning yet');
  ok('9-ball plates and strip');
}
{ // banner
  const foul = judge(play8({ balls: [1, 2, 3, 9, 10, 8] }), rec(1, [], { railAfter: false }));
  eq(banner(foul, false), { note: 'Foul: no ball reached a cushion after the hit.', foul: true, hint: 'Ball in hand: drag the cue ball.' }, 'a foul is red and ball in hand stays as the hint');
  eq(banner(foul, false, 'Rookie is thinking…'), { note: 'Foul: no ball reached a cushion after the hit.', foul: true, hint: 'Rookie is thinking…' }, 'the AI thinks: its wait replaces the hint, the ruling stays');
  eq(banner({ ...foul, hand: 'any' }, false, '').hint, '', 'the AI\'s turn, not thinking: no hint for the human');
  eq(banner({ ...foul, choice: [{ label: 'Shoot' }] }, false, 'x'), { note: 'Foul: no ball reached a cushion after the hit.', foul: true, hint: 'x' }, 'and shows over a decision the AI makes, the ruling still on (a time out on the break, #328)');
  eq(banner(newGame(8), false).hint, 'Ball in hand behind the line: drag the cue ball.', 'the break: in hand behind the head string');
  eq(banner(newGame(8), false, FIRST_SHOT).hint, 'Drag to aim. Pull the cue down, let go to shoot.', 'a new player\'s first stroke: the shot itself, in place of ball in hand');
  eq(banner(newGame(8), false, undefined, false, 'Unrated rematch.').hint, 'Ball in hand behind the line: drag the cue ball. Unrated rematch.', 'a match tag follows the hint, never replaces it');
  eq(banner(foul, false, 'Reconnecting…', false, 'Unrated rematch.').hint, 'Reconnecting… Unrated rematch.', 'and follows the wait too');
  eq(banner(foul, false, 'Alice to play', false, 'Unrated rematch.').hint, 'Alice to play. Unrated rematch.', 'a wait with no full stop gets one before the tag');
  eq(banner(play8({ note: 'Solids.' }), false), { note: 'Solids.', foul: false, hint: '' }, 'a ruling that is not a foul');
  const eight = play8({ solids: 0, balls: [8, 9] });
  eq(banner(eight, false), { note: '', foul: false, hint: 'Tap the pocket for the 8.' }, 'on the 8 with no call: the player must call it');
  eq(banner(setCall(eight, 2), false).hint, '', 'once called, the ask is gone');
  eq(banner(play8({ callAll: true }), false), { note: '', foul: false, hint: 'Tap the pocket for this shot.' }, 'Call every shot: every shot asks for a pocket');
  eq(banner(play8({ hand: 'any', note: 'Foul: scratch. Ball in hand.' }), false).hint, 'Drag the cue ball.', 'the ruling says ball in hand: the hint does not repeat it');
  eq(banner({ ...eight, callAll: true }, false).hint, 'Tap the pocket for the 8.', 'and the 8 is still the 8 there');
  eq(banner(play8({ callAll: true, hand: 'any' }), false).hint, 'Ball in hand: drag the cue ball. Tap the pocket for this shot.', 'in hand: place the ball, then call');
  eq(banner(play8({ callAll: true, lit: [1, 2] }), false).hint, 'Tap the pocket for this shot.', 'bank shots: the lit cushions say it, the banner would hide one');
  eq(banner(play8({ lit: [1, 2] }), false, '').hint, '', 'not on the AI turn');
  eq(banner({ ...newGame(9), phase: 'play', hand: false, push: true }, true).hint, 'Push out: no ball or cushion needed.', 'push out on');
  eq(banner({ ...play8(), phase: 'over', note: 'The 8 is down.' }, false), { note: '', foul: false, hint: '' }, 'the results card says it, not the banner');
  eq(banner({ ...foul, choice: [{ label: 'Shoot' }] }, false).note, '', 'a decision card says it, not the banner');
  const nine = { ...newGame(9), phase: 'play', hand: 'any', turn: 1, note: 'Foul: scratch.' };
  eq(banner({ ...nine, fouls: [0, 2] }, false).note, 'Foul: scratch, the cue ball dropped.', '9-ball on two fouls: the plate warns, the banner keeps to the ruling');
  const miss = judge(play8({ turn: 1 }), rec(1));
  eq(banner(miss, false, undefined, false, '', true), { note: 'No pot.', foul: false, hint: '', turn: 'Your turn.' }, 'the turn came to the player: why, and that it is theirs');
  eq(banner(judge(play8({ turn: 1 }), rec(-1)), false, undefined, false, '', true), { note: 'Foul: no ball hit.', foul: true, hint: 'Ball in hand: drag the cue ball.', turn: 'Your turn.' }, 'after a foul too, with ball in hand');
  eq(banner(miss, false, '', false, '', true), { note: 'No pot.', foul: false, hint: '' }, 'their own stroke rolls: the same note, so the banner does not pop it again');
  eq(banner(miss, false, undefined, false, '', false, true).note, 'No pot.', 'a match resumed on their turn');
  eq(banner(miss, false, FIRST_SHOT, false, '', true), { note: 'No pot.', foul: false, hint: FIRST_SHOT, turn: 'Your turn.' }, 'a new player too');
  eq(banner(judge(play8(), rec(1)), false, 'Rookie is thinking…'), { note: 'No pot: the turn passes.', foul: false, hint: 'Rookie is thinking…' }, 'the player missed: why the turn passed');
  eq(banner({ ...miss, choice: [{ label: 'Shoot' }] }, false, undefined, false, '', true), { note: '', foul: false, hint: '' }, 'a decision card says it');
  const potted = judge(play8({ solids: 0 }), rec(1, [[1, 0]])), say = (s, mine = true, cheer = true) => banner(s, false, undefined, false, '', false, mine, [], true, cheer).note;
  eq([say(potted), say(potted, true, false), say(potted, false), say(miss), say(newGame(8)), say(judge({ ...newGame(8), callAll: false }, rec(1, [[1, 0]])))], ['Potted. Shoot again.', '', '', 'No pot.', '', 'Potted. Shoot again.'], 'a new player\'s pot, the break\'s too: theirs only, and never over a ruling or before the break');
  eq([say(eight), say(play8({ callAll: true }))], ['', ''], 'a shot that needs a pocket: the line that asks for it shows at once');
  ok('banner');
}
{ // how long the banner holds a line (MatchHud.tsx, read as source)
  const src = readFileSync(new URL('./MatchHud.tsx', import.meta.url), 'utf8');
  assert.ok(src.includes("ms: (first && !novice) || rules.phase === 'break' ? 5000 : foul ? 2800 : 2600 }"), 'an opening line stays 5 s, but 2.6 s for a new player: how to shoot comes after it');
  ok('how long a line stays');
}
{ // a new player who has not aimed yet: how to shoot, until a stroke they aimed (GameScreen.tsx)
  const foul = judge(play8({ balls: [1, 2, 3, 9, 10, 8] }), rec(1, [], { railAfter: false })), eight = play8({ solids: 0, balls: [8, 9] }), say = (s, struck, push = false, free = false) => firstShot(s, struck, push, free);
  eq([say(newGame(8), false), say(play8(), false)], [FIRST_SHOT, FIRST_SHOT], 'before the first stroke it takes the place of ball in hand for the break');
  eq([say(play8(), true), say(judge(play8({ solids: 0 }), rec(1, [[1, 0]])), true)], [FIRST_SHOT, FIRST_SHOT], 'a pull with no aim leaves it on for the next shot');
  eq([say(foul, true), say(eight, true), say(play8(), true, true), say({ ...play8(), choice: [{ label: 'Shoot' }] }, true), say({ ...play8(), choice: [{ label: 'Shoot' }] }, false)], [undefined, undefined, undefined, undefined, undefined], 'after it, what the table asks for comes first: ball in hand, the pocket for the 8, a push out, a decision');
  eq([say(eight, false), say(play8({ hand: 'any' }), false)], [undefined, undefined], 'a match resumed on the 8 or with ball in hand: no stroke in this sitting yet, and the table asks first');
  eq([say(setCall(eight, 2), true), say(eight, true, false, true)], [FIRST_SHOT, FIRST_SHOT], 'a pocket called, or none to call: back to how to shoot');
  eq([firstShot(play8(), true, false, false, AIM_LINE), firstShot(eight, true, false, false, AIM_LINE)], [AIM_LINE, undefined], 'after a first miss, how to read the guide: what the table asks for still comes first');
  eq(banner(judge(play8({ turn: 1 }), rec(1)), false, AIM_LINE, false, '', true), { note: 'No pot.', foul: false, hint: AIM_LINE, turn: 'Your turn.' }, 'and the turn is said before it');
  ok('how to shoot');
}
{ // every foul the rules can write, in the words a player reads; the rules' own notes stay (replays and the site read them)
  const on = more => play8({ solids: 0, ...more }), nine = (more = {}) => ({ ...newGame(9), phase: 'play', hand: false, ...more });
  const TABLE = [
    ['scratch', judge(on(), rec(1, [[0, 2]])), 'Foul: scratch, the cue ball dropped.'],
    ['ball off the table', judge(on(), { ...rec(1), off: [3] }), 'Foul: ball off the table.'],
    ['no ball hit', judge(on(), rec(-1)), 'Foul: no ball hit.'],
    ['wrong ball first', judge(on(), rec(9)), 'Foul: wrong ball first, not a solid.'],
    ['wrong ball first', judge(on({ solids: 1 }), rec(1)), 'Foul: wrong ball first, not a stripe.'],
    ['wrong ball first', judge(on({ balls: [8, 9] }), rec(9)), 'Foul: wrong ball first.'],
    ['wrong ball first', judge(on({ balls: [1, 8, 9] }), rec(9, [[1, 0]])), 'Foul: wrong ball first.'],
    ['wrong ball first', judge(play8(), rec(8)), 'Foul: wrong ball first, the 8 is last.'],
    ['wrong ball first', judge(nine(), rec(3, [[1, 0]])), 'Foul: wrong ball first, not the lowest.'],
    ['ball behind the head string played from behind it', judge(on({ hand: 'kitchen' }), rec(1, [], { crossed: false })), 'Foul: first hit was behind the line.'],
    ['fewer than four balls to a rail', judge(newGame(9), rec(1)), 'Foul: under 4 balls hit a cushion.'],
    ['no rail after contact', judge(on(), rec(1, [], { railAfter: false })), 'Foul: no ball reached a cushion after the hit.'],
    ['the shot clock ran out', timeUp(on()), 'Foul: the shot clock ran out.'],
  ];
  for (const [why, s, words] of TABLE) {
    eq([s.note, told(s)], [`Foul: ${why}.`, words], why);
    const { note } = banner(s, false, '', false, '', false, false, ['You', 'Benji']);
    eq(note, `${words} Ball in hand: Benji.`, `${why}: and who has the cue ball`);
    assert.ok(note.length <= 70, `${note.length} letters, and 70 is what two small lines of the banner hold: ${note}`);
  }
  const src = readFileSync(new URL('../rules/rules.ts', import.meta.url), 'utf8').match(/const foul = ([\s\S]*?);\n/)[1], written = [...src.matchAll(/'([a-z][a-z ]{4,})'/g)].map(m => m[1]).filter(w => w !== 'kitchen');
  eq(new Set([...written, 'the shot clock ran out']), new Set(TABLE.map(([why]) => why)), 'a new foul in the rules needs a line here');
  eq(told(judge(newGame(8), rec(1, [[0, 2], [8, 1]]))), 'Foul: scratch, the cue ball dropped. The 8 went down on the break.', 'what follows a foul stays');
  eq(told(judge(newGame(8), rec(1))), 'Illegal break: under 4 balls hit a cushion.', 'a break that is no foul');
  eq(told({ ...judge(on(), rec(9)), note: 'Foul: wrong ball first. Next foul loses the rack.' }), 'Foul: wrong ball first, not a solid. Next foul loses the rack.', 'the three-fouls warning of a Career sheet');
  eq(banner({ ...judge(on(), rec(9)), note: 'Foul: wrong ball first. Next foul loses the rack.' }, false, '', false, '', false, false, ['You', 'Benji']).note, 'Foul: wrong ball first, not a solid. Next foul loses the rack.', 'and it goes before who has the cue ball');
  eq([told(judge(on(), rec(9)), 0), told(judge(on({ turn: 1 }), rec(1)), 0), told(judge(play8(), rec(8)), 0), told(judge(on({ balls: [8, 9] }), rec(9)), 0)], ['Foul: wrong ball first, not one of yours.', 'Foul: wrong ball first, not one of theirs.', 'Foul: wrong ball first, the 8 is last.', 'Foul: wrong ball first.'], 'a new player: no pool word for the groups, by either side');
  eq([true, false].map(novice => banner(judge(on(), rec(9)), false, '', false, '', false, false, ['You', 'Benji'], novice, false, 0).note), ['Foul: wrong ball first, not one of yours. Ball in hand: Benji.', 'Foul: wrong ball first, not a solid. Ball in hand: Benji.'], 'only while they have no XP');
  eq(['No pot: the turn passes.', 'Solids.', ''].map(note => told(play8({ note }))), ['No pot: the turn passes.', 'Solids.', ''], 'any other note as it is');
  const mine = judge(on({ turn: 1, solids: 1 }), rec(1, [[0, 2]]));
  eq(banner(mine, false, undefined, false, '', true, true, ['You', 'Rookie']), { note: 'Foul: scratch, the cue ball dropped.', foul: true, hint: 'Ball in hand: drag the cue ball.', turn: 'Your turn.' }, 'the opponent fouled: the hint says the rest');
  eq(banner(mine, false, undefined, false, '', false, false, ['Ann', 'Bo']), { note: 'Foul: scratch, the cue ball dropped. Ball in hand: Ann.', foul: true, hint: 'Drag the cue ball.' }, 'pass and play: the next player by name');
  ok('fouls in plain words');
}
{ // the reason alone, where no turn passes to anyone (the weekly table's visit)
  eq(['No pot: the turn passes.', 'Foul: scratch.', ''].map(cause), ['No pot.', 'Foul: scratch.', ''], 'the passing words go, a foul keeps its own');
  ok('the reason alone');
}
{ // the result card names the side that lost the rack: the shooter, whoever reads it
  const you = ['You', 'Rookie'], eight = (turn, r, more) => judge(play8({ solids: 0, balls: [8], call: 0, turn, ...(turn && { solids: 1 }), ...more }), r), in8 = (pocket, ...pots) => rec(8, [[8, pocket], ...pots]);
  const early = turn => judge(play8({ solids: 0, turn }), rec(turn ? 9 : 1, [[8, 0]])), off = r => ({ ...r, off: [8] });
  eq([early(0), early(1)].map(s => lostNote(s, you)), ['You potted the 8 before your own balls.', 'Rookie potted the 8 before their own balls.'], 'the 8 early, by the player and by the computer: what happened, for a player who does not know the rule');
  eq(lostNote(early(1), ['Ann', 'Bo $&']), 'Bo $& potted the 8 before their own balls.', 'pass and play and online: by name, as it is written');
  const open8 = judge(play8(), rec(1, [[8, 1]])), foul8 = judge(play8({ solids: 0 }), rec(1, [[0, 2], [8, 1]])), both8 = judge(play8({ solids: 0, balls: [3, 8] }), rec(3, [[3, 1], [8, 2]]));
  eq([open8, foul8, both8].map(s => lostNote(s, you)), ['You potted the 8 before your own balls.', 'You potted the 8 before your own balls.', 'You lost the rack: the 8 went down early.'], 'on an open table and on a foul too; with the last ball, none is left to name');
  eq(lostNote(judge(play8({ balls: [8] }), rec(8, [[8, 0]])), you), 'You lost the rack: the 8 went down on a foul.', 'the 8 alone on an open table: nothing was left to pot first');
  for (const [r, more, why] of [[off(rec(8)), {}, 'the 8 left the table'], [in8(0, [0, 1]), {}, 'the 8 went down on a foul'], [in8(3), {}, 'the 8 went in a pocket that was not called'], [in8(0), { lit: [2, 3], bank: 1 }, 'the 8 went in without a bank']])
    eq([0, 1].map(p => lostNote(eight(p, r, more), you)), [`You lost the rack: ${why}.`, `Rookie lost the rack: ${why}.`], why);
  const over = (winner, note) => ({ ...play8(), phase: 'over', winner, note });
  eq([over(1, 'Lost the rack: the 8 went in another pocket than the last ball\'s.'), over(0, 'Three fouls in a row.'), over(1, 'Three fouls in a row: the rack is lost.')].map(s => lostNote(s, you)),
    ['You lost the rack: the 8 went in another pocket than the last ball\'s.', 'Rookie fouled three times in a row.', 'You fouled three times in a row: the rack is lost.'], 'a Career sheet\'s last pocket, and three fouls');
  eq([over(0, 'The 8 is down.'), over(1, 'The 9 is down.'), over(1, 'You shot well.')].map(s => lostNote(s, you)), ['The 8 is down.', 'Rookie potted the 9.', 'You shot well.'], 'a loss names who potted the last ball: a win keeps its line, and any other note is as it is');
  eq(lostNote(over(0, 'The 8 is down.'), ['Ann', 'Bob']), 'Ann potted the 8.', 'pass and play: by name');
  ok('who lost the rack');
}
{ // when the banner pops a note
  const balls = [1, 2], last = { note: 'Push out.', balls };
  eq([fresh(null, 'Push out.', balls), fresh(null, '', balls)], [true, false], 'a first note pops, no note does not');
  eq([fresh(last, noteKey('Push out.', true), balls), noteKey('', true)], [true, ''], 'the turn comes back with the same note and balls (a push out passed back): it pops, but no note never does');
  eq(fresh(last, 'Push out.', balls), false, 'the same note back after a decision card closes does not pop again');
  eq([fresh(last, 'Solids.', balls), fresh(last, 'Push out.', [1, 2])], [true, true], 'a new ruling or a new shot pops');
  ok('banner pop');
}
{ // what VoiceOver says after a shot: one sentence, as a second announcement would cut the first one off
  const names = ['You', 'Rookie'], shooter = s => plates(s, names).find(p => p.on).label, before = play8({ solids: 0 });
  const say = (a, b, mine) => spoken(banner(b, false, undefined, false, '', false, mine).note, shooter(a), shooter(b));
  eq(say(before, judge(before, rec(-1))), 'Foul: no ball hit. Rookie, to shoot, stripes, 7 left', 'the ruling, then whose turn it is');
  eq(say(before, judge(before, rec(1, [[1, 0]]))), 'You, to shoot, solids, 6 left', 'a pot that keeps the turn has no ruling: the balls left');
  eq([spoken('', 'You, to shoot', 'You, to shoot'), spoken('Push out.', 'You, to shoot', 'You, to shoot')], ['', 'Push out.'], 'nothing new, nothing said; the same shooter is not said again');
  const nine = s => toShoot(s, shooter(s)), on = { ...newGame(9), phase: 'play' }, pot = (id, hit = 1) => spoken('', nine(on), nine(judge(on, rec(hit, [[id, 0]]))));
  eq([pot(1), pot(5), toShoot(before, 'You')], ['You, to shoot, ball 2 to hit, 8 left', 'You, to shoot, ball 1 to hit, 8 left', 'You'], '9-ball: each pot says the ball to hit, also when it stays the same');
  ok('spoken on iOS');
}
{ // the table's haptic at a ruling: a foul warns; a finished rack has none here, as the results sheet owns it (a win only)
  const onEight = play8({ solids: 0, balls: [8, 9, 10] });
  const won = judge({ ...onEight, call: 0 }, rec(8, [[8, 0]])), lost = judge({ ...onEight, call: 0 }, rec(8, [[8, 0], [0, 1]]));
  eq([won.phase, won.winner, lost.phase, lost.winner, lost.foul], ['over', 0, 'over', 1, true], 'the 8 in: a win; the 8 in with a scratch: a loss on a foul');
  eq([warns(won), warns(lost)], [false, false], 'a finished rack, won or lost, buzzes nothing on the table');
  eq([warns(judge(play8(), rec(-1))), warns(judge(play8(), rec(1, [[1, 0]])))], [true, false], 'a foul with the rack still on warns; a clean pot does not');
  ok('ruling haptic');
}
{ // the result card's score in its first line: a match of one rack, offline and no Career stage, on a short portrait window
  const one = { long: false, tour: false, net: false }, P = [375, 667];
  for (const [name, m, window, brief] of [
    ['Quick match, Pass and play', {}, P, true], ['at 320x568', {}, [320, 568], true], ['at 360x767', {}, [360, 767], true],
    ['at 360x768', {}, [360, 768], false], ['at 360x800, text 1.15', {}, [360, 800, 1.15], false], ['at 360x800, text 1.3', {}, [360, 800, 1.3], true], ['at 360x830, text 1.3', {}, [360, 830, 1.3], true], ['at 360x831, text 1.3', {}, [360, 831, 1.3], false], ['at 390x844, text 2, drawn at 1.3', {}, [390, 844, 2], false], ['at 390x844', {}, [390, 844], false], ['landscape', {}, [667, 375], false],
    ['a race', { long: true }, P, false], ['a tournament, a Career stage (useCareerMatch gives it a tour)', { tour: true }, P, false], ['an online match, a friend cup', { net: true }, P, false],
  ]) eq(briefScore({ ...one, ...m }, ...window), brief, name);
  ok('the short score');
}
{ // the day's line (income.ts dayNote) on a won Career stage or cup, the two cards that fill a small window
  const stage = { tour: true, stage: true, won: true };
  for (const [name, m, window, room] of [
    ['a stage at 375x667', {}, [375, 667], true], ['at 360x640', {}, [360, 640], false], ['at 375x667, text 1.3', {}, [375, 667, 1.3], false], ['at 393x852, text 1.3', {}, [393, 852, 1.3], true],
    ['at 852x393', {}, [852, 393], true], ['at 667x375', {}, [667, 375], true], ['at 852x393, text 1.3', {}, [852, 393, 1.3], false], ['at 568x320', {}, [568, 320], false],
    ['a cup at 375x667', { stage: false }, [375, 667], false], ['a cup at 393x852', { stage: false }, [393, 852], true],
    ['a stage lost at 360x640', { won: false }, [360, 640], true], ['lost at 852x393, text 1.3', { won: false }, [852, 393, 1.3], false], ['a quick match at 320x568', { tour: false, stage: false }, [320, 568], true],
  ]) eq(dayRoom({ ...stage, ...m }, ...window), room, name);
  ok('the day line\'s room');
}
{ // the clock chip
  const at = s => { const c = clockText(s); return [c.text, c.red]; };
  eq([at(86400), at(3601), at(3600), at(76), at(75), at(60), at(45), at(10), at(1)],
    [['24h', false], ['2h', false], ['60m', false], ['2m', false], ['45', false], ['45', false], ['45', false], ['10', true], ['1', true]],
    'a day in hours, then minutes, then seconds; a live shot clock holds at 45 while the balls roll (up to 30 s more)');
  eq([clockText(7200).label, clockText(600).label, clockText(30).label], ['Turn clock: 2 hours', 'Turn clock: 10 minutes', 'Shot clock: 30 seconds'], 'read aloud');
  eq([clockText(75, true), clockText(60, true).text], [{ text: '75', label: 'Turn clock: 75 seconds', red: false }, '60'], 'a turn-by-turn turn\'s last 75 s count down from 75, not a shot clock');
  eq(clockText(10, true).red, true, 'red for its last 10 too');
  ok('clock chip');
}
