// Run: npm test   (the progression model: levels, pay, cues, feats, gates and the saved profile)
import assert from 'node:assert';
import { CUE, HOLES, P } from '../physics/engine.ts';
import { afterSoft, auraLine, brakeAt, brakeLine, flukeLine, gold, maxLine, newBrake, hindsight, newOmen, newPast, omenLine, pastLine, mog, mogLead, mogLine, newSoft, noteSunk, notch, overdrive, ramOwes, ratchet, softCan, softHands, softLine, STEPS, trickFor, whatever } from './tricks.ts';
import { ahead, judge, newGame, newRec } from '../rules/rules.ts';
import { CUE_IDS, CUES, specs, stick } from './cues.ts';
import { readdirSync, readFileSync } from 'node:fs';
import { hustler, matchFeats, matchPay, newLedger, noteHook, noteShot, NOT_RUN, online, timedOut, RAN_OUT, rackOver, settle, shotPay } from './pay.ts';
import { masteryLevel, maxStats, nextPick, readMastery } from './mastery.ts';
import { cueStats } from './levels.ts';
import { readStash } from './stash.ts';
import { stage } from '../career/stages.ts';
import { CAREER } from './economy.ts';
import { buy, feat, featCount, routed, featName, FEATS, gain, levelNote, levelOf, matchEnd, MAX_LEVEL, NEW, opens, PACKS, passPlay, readProfile, runOwe, select, unlock, VENUES } from './profile.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

eq(levelOf(0), { level: 1, into: 0, need: 200 }, 'a new player is level 1 with 200 XP to go');
eq(levelOf(199).level, 1, 'one short of 200 is still level 1'); eq(levelOf(200), { level: 2, into: 0, need: 250 }, '200 XP leaves level 1');
eq(levelOf(68599).level, 49, 'one short of the cap'); eq(levelOf(68600), { level: 50, into: 0, need: 0 }, '68,600 XP is the cap, level 50');
eq(levelOf(1e6).level, 50, 'XP past the cap stays level 50');
ok('levels: 200 + 50 per level to leave it, cap 50');

{ const near = (a, b, msg) => assert(Math.abs(a - b) < 0.01, `${msg}: ${a} vs ${b}`);
  const h = stick('house');
  near(h.maxSpeed, 3.88, 'House Cue top speed'); near(h.breakSpeed, 10.34, 'House Cue break'); near(h.tipLimit, 0.367, 'House Cue tip limit');
  eq([h.squirt, h.maxElev], [CUE.squirt, CUE.maxElev], 'the rest of the engine cue is kept');
  near(stick('ratchet').maxSpeed, 4.06, 'Power 5'); near(stick('marquise').tipLimit, 0.5, 'Spin 10: 0.50 R'); near(stick('twig').tipLimit, 0.33, 'Spin 1: 0.33 R');
  near(stick('heirloom').maxSpeed, 4.41, 'Power 9');
  near(stick('ram').maxSpeed, 4.5, 'Power 10: the cap'); near(stick('ram').breakSpeed, 12, 'Power 10 break');
  eq(stick('marquise').squirt, 0, 'Marquise: no squirt');
  // the tricks of the stick act in a match against the AI only (on), and never for a matched game
  near(stick('ironwood', false, undefined, true).breakSpeed / stick('ironwood').breakSpeed, 1.2, 'Ironwood: the break 20% faster in a match');
  eq([stick('ironwood', false, undefined, true).maxSpeed, stick('ironwood', true, undefined, true).breakSpeed], [stick('ironwood').maxSpeed, stick('house').breakSpeed], 'the shot speed stays, and a matched game has no trick');
  eq([stick('marquise', false, undefined, true).minElev, stick('marquise').minElev, stick('coil', false, undefined, true).curl, stick('coil').curl], [0, CUE.minElev, 1.5, undefined], 'Marquise: dead flat; Coil: curl 1.5; neither outside a match');
  eq(stick('ram', true), h, 'matched: House Cue stats, tricks off'); eq(stick('marquise', true).squirt, CUE.squirt, 'a matched Marquise squirts');
  eq(Object.keys(CUES).length, 26, '26 cues'); eq(CUES.house.aim, 5, 'House Cue Aim 5');
  for (const id of CUE_IDS) { const c = CUES[id]; assert([c.price !== undefined, !!c.feat, !!c.level, !!c.get, id === 'house'].filter(Boolean).length === 1, `${id}: one way to get it`); assert(!c.feat || FEATS[c.feat]?.cue === id, `${id}: its feat gives it`); }
  eq(CUE_IDS.filter(id => CUES[id].price !== undefined).reduce((a, id) => a + CUES[id].price, 0), 23100, 'the six coin cues cost 23,100');
  // Every cue has a live way to get it (the rack shows them all): a price, a feat that gives it, a level under the cap,
  // a built boss stage whose chapter reward is the cue, or a `get` that the app grants with unlockCue (App.tsx or src/, tests aside).
  const src = new URL('../', import.meta.url), app = [readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8'),
    ...readdirSync(src, { recursive: true }).filter(f => /\.tsx?$/.test(f) && !/test/.test(f)).map(f => readFileSync(new URL(f, src), 'utf8'))].join('\n');
  const prize = id => CAREER.chapters.some(ch => ch.reward.some(d => d.kind === 'cue' && d.id === id) && stage(`${ch.id}-10`));
  for (const id of CUE_IDS) { const c = CUES[id]; assert(id === 'house' || c.price !== undefined || (c.feat && FEATS[c.feat]?.cue === id) || (c.level && c.level <= MAX_LEVEL) || (c.get && (prize(id) || app.includes(`unlockCue('${id}')`))), `${id}: no way to get it`); }
  eq([CUE_IDS.length, CUE_IDS.filter(id => /coming/i.test(CUES[id].note ?? ''))], [26, []], '26 cues, none said to come later');
  eq(['house', 'performative', 'marquise', 'heirloom'].map(id => CUES[id].rarity), [0, 1, 2, 3], 'rarity from the economy data: Common, Rare (the Performative moved up), Epic, Legendary');
  ok('cue stats give the engine cue');
  { const { shot, brk, tipMm, guideCm } = specs('house'); eq([shot.toFixed(2), brk.toFixed(1), tipMm.toFixed(1), guideCm], ['3.88', '10.3', '10.5', 32], 'House Cue in real units'); }
  eq(specs('ram').shot.toFixed(2) + ' ' + specs('ram').brk.toFixed(1), '4.50 12.0', 'Ram: Power 10');
  eq([specs('twig').guideCm, specs('heirloom').guideCm], [10, 54], 'Aim 1: 10 cm, Aim 9: 54 cm'); eq(specs('surveyor').guideCm, 27, 'Surveyor: 15% off the 32 cm of Aim 5');
  ok('cue stats in real units');
}

{ const pay = (pRef, more = {}) => shotPay({ pRef, ...more });
  eq(pay(0.9), { xp: 10, coins: 4 }, 'Routine direct pot: the base pay');
  eq([0.8, 0.55, 0.3, 0.12, 0.1199].map(p => pay(p).xp), [10, 15, 25, 40, 60], 'bands: Routine from .80, Solid .55, Tough .30, Brutal .12, Outrageous under');
  eq(pay(0.6, { type: 'bank' }), { xp: 19, coins: 8 }, 'Solid bank: x1.5 x1.25, rounded');
  eq([pay(0.9, { type: 'combo' }).xp, pay(0.9, { type: 'kick' }).xp], [13, 15], 'combo x1.25, kick x1.5');
  eq([1, 2, 3, 4, 5, 6].map(tier => pay(0.9, { tier }).xp), [8, 9, 10, 11, 12, 13], 'tiers Rookie .8 to Legend 1.3');
  eq(pay(0.9, { boss: 5 }).xp, 12, 'a boss of rating 5: x1.2');
  eq(pay(0.9, { tier: 7 }).xp, 13, 'a pot against the Masters pays as against Legend');
  for (const tier of [0, 8, 1.5, -1]) assert.throws(() => pay(0.9, { tier }), /tier/, `tier ${tier} is a bug`);
  eq([0, 3, 7, 9].map(run => pay(0.9, { run }).xp), [10, 13, 17, 17], 'run: +10% per pot in a row, at most +70%');
  eq(pay(0.9, { cue: 'twig' }).xp, 15, 'Twig: x1.5'); eq(pay(0.9, { cue: 'ram' }).xp, 10, 'other cues: x1');
  eq(pay(0.05, { type: 'kick', tier: 6, run: 7, cue: 'twig' }), { xp: 120, coins: 48 }, 'all multipliers together: at most x12');
  eq(pay(null, { type: 'kick' }).xp, 10, 'a fluke pays as Routine'); eq(pay(0.05, { brk: true }).xp, 10, 'a break pot pays as Routine');
  eq(pay(0.05, { type: 'bank', hand: true }).xp, 15, 'first shot after ball in hand: at most Solid, no type x'); eq(pay(0.9, { hand: true }).xp, 10, 'ball in hand keeps a lower band');
  eq(pay(0.05, { foul: true }), { xp: 0, coins: 0 }, 'a foul pot pays nothing'); eq(pay(0.05, { theirs: true }), { xp: 0, coins: 0 }, 'the opponent\'s ball pays nothing');
  ok('shot pay');
}

{ eq(matchPay({ tier: 3, won: true, fouls: 1 }), { xp: 180, coins: 120 }, 'a win: 60 and 40 a tier');
  eq(matchPay({ tier: 3, won: true, fouls: 0 }), { xp: 216, coins: 144 }, 'a win with no fouls: +20%');
  eq(matchPay({ tier: 2, won: false, ownPotted: 7, fouls: 0 }), { xp: 40, coins: 20 }, 'a loss with all 7 down: 20 and 10 a tier');
  eq(matchPay({ tier: 2, won: false, ownPotted: 3, fouls: 2 }), { xp: 17, coins: 9 }, 'a loss pays for the share of own balls potted');
  eq(matchPay({ tier: 2, won: false, ownPotted: 9, fouls: 0 }).xp, 40, 'at most 7 own balls count');
  eq(matchPay({ tier: 6, won: false, ownPotted: 6, fouls: 0, early: true }), { xp: 0, coins: 0 }, 'early 8, concede or quit: nothing');
  eq(matchPay({ tier: 7, won: true, fouls: 1 }), { xp: 3600, coins: 2400 }, 'a win against the Masters: 10 times Legend');
  eq(matchPay({ tier: 7, won: true, fouls: 0 }), { xp: 4320, coins: 2880 }, 'and its no-foul bonus');
  eq(matchPay({ tier: 7, won: false, ownPotted: 7, fouls: 0 }), matchPay({ tier: 6, won: false, ownPotted: 7, fouls: 0 }), 'a loss to the Masters pays as a loss to Legend');
  for (const tier of [0, 8, NaN]) assert.throws(() => matchPay({ tier, won: true, fouls: 0 }), /tier/, `match tier ${tier} is a bug, as vs() has it`);
  eq(matchPay({ tier: 7, won: false, ownPotted: 7, fouls: 0, early: true }).xp, 0, 'and a concede nothing');
  ok('match pay vs AI');
}
{ // online (#253): 1.5 times a match against Hustler (216 XP and 144 coins for a win with no fouls), a friend game half that
  eq(settle(newLedger(), { ...online(false), won: true, early: false }).match, { xp: 324, coins: 216 }, 'an online win');
  eq(settle(newLedger(), { ...online(true), won: true, early: false }).match, { xp: 162, coins: 108 }, 'a friend game win');
  eq(matchPay({ ...online(false), won: false, ownPotted: 7, fouls: 0 }), { xp: 90, coins: 45 }, 'an online loss: 1.5 times 60 and 30');
  eq(matchPay({ ...online(true), won: false, ownPotted: 7, fouls: 0 }), { xp: 45, coins: 23 }, 'a friend game loss: half that');
  eq([shotPay({ pRef: 0.9, ...online(false) }), shotPay({ pRef: 0.9, ...online(true) })], [{ xp: 15, coins: 6 }, { xp: 8, coins: 3 }], 'a routine pot: 10 and 4 times 1.5, and 0.75');
  // ranked (#256): on top, a bonus by the opponent's season points, from none at Silver's 1400 to half at 2000 and over
  eq([online(false, 1300), online(false, 1400)], [online(false), online(false)], 'ranked against Bronze or the foot of Silver: as online');
  eq([online(false, 1700).tour, online(false, 2000).tour, online(false, 2600).tour], [1.875, 2.25, 2.25], 'a quarter more against 1700, half from 2000');
  ok('online pay: 1.5 times a mid-tier AI match, friend games half, ranked more by the opponent');
}

{ eq(NEW, { xp: 0, coins: 0, owned: ['house'], cue: 'house', feats: {}, mastery: {}, rival: { 8: { rating: 1, matches: 0 }, 9: { rating: 1, matches: 0 } }, trophies: [0, 0, 0, 0] }, 'a new profile: House Cue, nothing else');
  eq(gain(NEW, { xp: 40, coins: 20 }), { profile: { ...NEW, xp: 40, coins: 20 }, from: 1, to: 1, bonus: 0 }, 'pay adds up');
  eq(gain({ ...NEW, xp: 190 }, { xp: 40, coins: 20 }), { profile: { ...NEW, xp: 230, coins: 90 }, from: 1, to: 2, bonus: 70 }, 'a level-up pays 50 + 10 x the new level');
  eq(gain(NEW, { xp: 450, coins: 0 }).bonus, 150, 'two level-ups pay both');
  const at19 = { ...NEW, xp: 11250 }; eq(levelOf(at19.xp).level, 19, '11,250 XP is level 19');
  eq(gain({ ...at19, owned: ['house', 'ratchet', 'optic'] }, { xp: 1100, coins: 0 }).profile.owned, ['house', 'ratchet', 'optic', 'twig'], 'level 20 gives the Twig');
  eq(gain({ ...at19, owned: ['house', 'ratchet', 'optic', 'twig'] }, { xp: 1100, coins: 0 }).profile.owned, ['house', 'ratchet', 'optic', 'twig'], 'once');
  eq(gain(NEW, { xp: 44850, coins: 0 }).profile.owned, ['house', 'ratchet', 'gyro', 'optic', 'airbrake', 'twig'], 'a level cue belongs to anyone at or past its level: 8, 14, 20, 28, 40');
  eq(gain(NEW, { xp: 2449, coins: 0 }).profile.owned, ['house'], 'level 7: none yet'); eq(levelNote(gain(NEW, { xp: 2450, coins: 0 })), 'Level 8! · 0/550 XP', 'level 8: the Ratchet is a cue drop (award), not words');
  eq(gain(NEW, { xp: 0, coins: 0 }).profile === NEW, false, 'the old profile is not changed'); eq(NEW.xp, 0, 'NEW stays new');
  eq(levelNote(gain(NEW, { xp: 40, coins: 0 })), 'Level 1 · 40/200 XP', 'no level-up: the level and the XP into it');
  const up = (p, pay) => levelNote(gain(p, pay)); // the level's coins, diamonds and cue are drops (award, resultsRow), not on this line
  eq(up({ ...NEW, xp: 190 }, { xp: 40, coins: 0 }), 'Level 2! · 30/250 XP', 'a level-up on the same line');
  eq(up(at19, { xp: 1100, coins: 0 }), 'Level 20! · 0/1150 XP', 'level 20: the Twig is a drop, not words');
  eq(up({ ...NEW, xp: 68500 }, { xp: 100, coins: 0 }), 'Level 50!', 'the cap has no XP to go');
  eq(levelNote(gain({ ...NEW, xp: 68600 }, { xp: 40, coins: 0 })), 'Level 50', 'nor after it');
  eq(up(NEW, { xp: 450, coins: 0 }), 'Level 3! · 0/300 XP', 'two level-ups: one line');
  ok('pay and level-ups');
}
{ const rich = { ...NEW, coins: 1000 };
  eq(buy(rich, 'ironwood'), { ...rich, coins: 400, owned: ['house', 'ironwood'] }, 'buying costs the price');
  eq(buy({ ...rich, coins: 599 }, 'ironwood').coins, 599, 'not enough coins: no sale'); eq(buy({ ...rich, coins: 600 }, 'ironwood').coins, 0, 'the last coin buys it');
  eq(buy({ ...rich, owned: ['house', 'ironwood'] }, 'ironwood').coins, 1000, 'an owned cue is not sold again');
  eq(buy(rich, 'banker'), rich, 'a feat cue has no price'); eq(buy({ ...NEW, coins: 1e5 }, 'heirloom').coins, 1e5, 'nor the Heirloom');
  eq(select(rich, 'ironwood'), rich, 'a cue not owned cannot be selected');
  eq(select({ ...rich, owned: ['house', 'ironwood'] }, 'ironwood').cue, 'ironwood', 'an owned one can');
  eq(select(rich, 'house') === rich, true, 'the cue in use: the same profile, nothing to save');
  eq(unlock(NEW, 'surveyor').owned, ['house', 'surveyor'], 'unlock gives a cue'); eq(NEW.owned, ['house'], 'and leaves the old profile');
  const pen = unlock(NEW, 'surveyor'); eq(unlock(pen, 'surveyor') === pen, true, 'an owned cue: the same profile, nothing to save');
  ok('buying, selecting and unlocking');
}
{ let p = NEW;
  for (let i = 0; i < 29; i++) p = feat(p, 'bank');
  eq([featCount(p, 'bank'), p.owned], [29, ['house']], '29 banks of 30');
  p = feat(p, 'bank'); eq([featCount(p, 'bank'), p.owned], [30, ['house', 'banker']], 'the 30th gives the Banker');
  p = feat(p, 'bank'); eq([featCount(p, 'bank'), p.owned], [30, ['house', 'banker']], 'the count stops at 30, the cue is given once');
  p = feat(NEW, 'reel', 25); eq([p.coins, p.owned], [500, ['house']], 'Reel It In pays 500 coins and gives no cue');
  eq(Object.entries({ purist: 'nonchalant', escape: 'star', lives: 'hindsight', spin: 'coil', legend: 'daybreak', thirteen: 'sixseven', heater: 'aura', unbeaten: 'marble' }).map(([f, c]) => feat(NEW, f, FEATS[f].count).owned[1] === c), Array(8).fill(true), 'the feats that give cues');
  p = feat(NEW, 'long', 25); eq(p.coins, 300, 'Long Shot pays 300 coins'); eq(feat(p, 'long').coins, 300, 'once');
  p = feat(NEW, 'kick', 15, true); eq([featCount(p, 'kick'), p.owned], [7, ['house']], 'scenarios give at most half of Kick Start (7 of 15)');
  p = feat(p, 'kick', 8); eq(p.owned, ['house', 'vernier'], 'play makes up the rest');
  eq(featCount(feat(NEW, 'giant', 1, true), 'giant'), 0, 'Giant Killer cannot come from a scenario');
  const lost = { ...NEW, feats: { bank: { play: 30, scen: 0 } } };
  eq(feat(lost, 'bank').owned, ['house', 'banker'], 'a count reached with its cue missing gives the cue');
  eq(feat(feat(lost, 'bank'), 'bank').owned, ['house', 'banker'], 'still once');
  eq(feat({ ...NEW, coins: 300, feats: { long: { play: 25, scen: 0 } } }, 'long').coins, 300, 'coins are not paid again');
  // levels.alreadyOwned: a feat or a level that would give a cue already owned (by its pieces, or the web starter) pays its pieces instead
  const near = { ...NEW, owned: ['house', 'banker'], feats: { bank: { play: 29, scen: 0 } } };
  eq(routed(near, feat(near, 'bank')), ['banker'], 'the 30th bank shot, the Banker owned: its route passed');
  eq([routed(near, near), routed(feat(near, 'bank'), feat(feat(near, 'bank'), 'bank'))], [[], []], 'not passed, or passed before: none');
  eq(routed({ ...near, owned: ['house'] }, feat({ ...near, owned: ['house'] }, 'bank')), [], 'not owned: the feat gives the cue');
  const lv7 = { ...NEW, xp: 1950, owned: ['house', 'ratchet'] }; // level 7; the Ratchet comes at 8
  eq([levelOf(lv7.xp).level, routed(lv7, gain(lv7, { xp: 500, coins: 0 }).profile)], [7, ['ratchet']], 'level 8 passed with the Ratchet owned');
  ok('feats');
}

{ eq(opens(PACKS, 1), ['Pots'], 'level 1: Pots'); eq(opens(PACKS, 10), ['Pots', 'Cut shots', 'Banks', 'Position', '9-ball'], 'level 10');
  eq(opens(PACKS, 22).length, 9, 'level 22: all nine packs');
  eq(opens(VENUES, 0), ['Garage'], 'no stars: the Garage'); eq([opens(VENUES, 14), opens(VENUES, 15)], [['Garage'], ['Garage', 'Corner Bar']], 'the Corner Bar opens at 15 stars (career.chapters[].gate), not at the old 8');
  eq([opens(VENUES, 74).at(-1), opens(VENUES, 75).at(-1)], ['Tournament Floor', 'Penthouse'], '75 stars: the Penthouse');
  eq(VENUES.map(v => v[0]), ['Garage', 'Corner Bar', 'Social Club', 'Pool Hall', 'Tournament Floor', 'Penthouse'], 'the venue names and their order stay');
  ok('gates: packs by level, venues by stars');
}

{ for (const t of [null, '{oops', '[1,2]', '"x"', 'null', '7']) eq(readProfile(t), NEW, `${t}: a new profile`);
  readProfile(null).owned.push('x'); eq(NEW.owned, ['house'], 'the new profile is not shared');
  const all = { xp: 12345, coins: 678, owned: ['house', 'ironwood', 'ratchet', 'optic', 'twig'], cue: 'ironwood', feats: { bank: { play: 12, scen: 3 }, long: { play: 25, scen: 0 } }, mastery: { ironwood: { xp: 1200, power: 1, spin: 0, aim: 1, paid: 2 } }, rival: { 8: { rating: 3.4, matches: 12 }, 9: { rating: 1.6, matches: 2 } }, trophies: [3, 2, 0, 1] };
  eq(readProfile(JSON.stringify(all)), all, 'a good save round trips');
  eq(readProfile(JSON.stringify({ ...all, trophies: [4, -1, 'x'] })).trophies, [0, 0, 0, 0], 'a bad medal is none');
  eq(readProfile(JSON.stringify({ coins: 5 })), { ...NEW, coins: 5 }, 'an older save keeps what it has');
  ok('a missing, damaged or good save');
}
{ const p = readProfile(JSON.stringify({ xp: -5, coins: 'lots', owned: ['twig', 'laser', 'twig', 7], cue: 'golden', feats: { bank: { play: 2.7, scen: -1 }, storm: { play: 3 }, kick: 'x' }, extra: 1 }));
  eq(p, { xp: 0, coins: 0, owned: ['house', 'twig'], cue: 'house', feats: { bank: { play: 2, scen: 0 } }, mastery: {}, rival: NEW.rival, trophies: [0, 0, 0, 0] }, 'bad values take their defaults, unknown cues and feats are dropped, House Cue is always owned');
  eq(readProfile(JSON.stringify({ owned: [], cue: 'house' })).owned, ['house'], 'House Cue cannot be lost');
  eq(readProfile(JSON.stringify({ owned: 'house', cue: 'twig' })).cue, 'house', 'a selected cue that is not owned: House Cue');
  eq(readProfile(JSON.stringify({ xp: 1e300, coins: Infinity })).xp, 1e9, 'numbers are clamped');
  eq(readProfile('{"coins": 1e999}').coins, 1e9, 'even past what JSON can hold');
  eq(readProfile(JSON.stringify({ xp: 12350 })).owned, ['house', 'ratchet', 'optic', 'twig'], 'level 20 owns the Twig and the cues of the levels before');
  eq(readProfile(JSON.stringify({ xp: 12349 })).owned, ['house', 'ratchet', 'optic'], 'level 19 does not own the Twig');
  eq(readProfile(JSON.stringify({ feats: { spin: { play: 75, scen: 0 } } })).owned, ['house', 'coil'], 'a feat that is already full gives its new cue');
  eq(readProfile(JSON.stringify({ feats: { spin: { play: 74, scen: 0 } } })).owned, ['house'], 'one short does not');
  ok('bad values in a save');
}

{ eq([0, 299, 300, 999, 1000, 2500, 4999, 5000, 1e6].map(x => masteryLevel(x).level), [1, 1, 2, 2, 3, 4, 4, 5, 5], 'old mastery levels at 300, 1,000, 2,500, 5,000 cue XP (the migration reads them)');
  ok('old cue mastery levels');
}
{ const t = { power: 7, spin: 3, aim: 8 }; eq(stick('ratchet', false, t).maxSpeed, stick('star').maxSpeed, 'Power 7 from levels hits like a Power 7 cue');
  eq(stick('ratchet', true, t), stick('house'), 'matched ignores levels'); eq(specs('house', { power: 3, spin: 3, aim: 6 }).guideCm, 38, 'Aim 6: one point longer than Aim 5');
  ok('levelled stats on the table');
}
{ const m = readMastery({ house: { xp: 1000, power: 1, spin: 1, aim: 0, paid: 2 }, twig: { xp: 50, power: 1, paid: 1 }, ram: { xp: 5000, power: 1, paid: 1 }, bogus: { xp: 5 }, ratchet: { xp: 300, power: 1, spin: 1, paid: 2 }, whisper: 'x', ironwood: { xp: 300, spin: 1, paid: 1 } });
  eq(m.house, { xp: 1000, power: 1, spin: 1, aim: 0, paid: 2 }, 'a good record stays'); eq(m.twig, { xp: 50, power: 0, spin: 0, aim: 0, paid: 0 }, 'the Twig loses points');
  eq(m.ram.power, 0, 'past 10: points off'); eq(m.ratchet, { xp: 300, power: 0, spin: 0, aim: 0, paid: 1 }, 'more points than the level: points off, XP kept, paid at most the points');
  eq(m.ironwood, { xp: 300, power: 0, spin: 0, aim: 0, paid: 1 }, 'a point on a locked stat: off');
  eq(['bogus', 'whisper'].map(k => k in m), [false, false], 'unknown cues and bad records dropped');
  eq(readMastery({ house: { xp: -5, power: 9, paid: 99 } }).house, { xp: 0, power: 0, spin: 0, aim: 0, paid: 0 }, 'out of range numbers fixed');
  eq(readMastery({ house: { xp: 1000, paid: 4 } }).house.paid, 2, 'no more paid steps than the level has points');
  eq(readProfile(JSON.stringify({ mastery: { house: { xp: 300, power: 1, paid: 1 } } })).mastery.house.power, 1, 'mastery is read with the profile');
  eq(readProfile(null).mastery, {}, 'no save: no mastery');
  ok('a saved mastery is read defensively');
}
{ // Tuningmaxxing: 3 cues at level 6 or higher gives the Maxxed (it was every tuning step paid on 3 cues)
  const ids = ['house', 'ironwood', 'ratchet'], { readStash } = await import('./stash.ts'), { levelUp } = await import('./levels.ts');
  const st = levels => ({ ...readStash(null), levels, pieces: { house: 99, ironwood: 99, ratchet: 99 } });
  const p = { ...NEW, coins: 1e5, owned: ids }, s = st({ house: 6, ironwood: 6, ratchet: 5 });
  eq([featCount(p, 'tuning', s), featCount(p, 'tuning', st({ house: 9, ironwood: 7 }))], [2, 2], '2 cues at level 6: not yet');
  const up = levelUp(p, s, 'ratchet');
  eq([featCount(up.profile, 'tuning', up.stash), up.profile.owned.at(-1), up.profile.coins], [3, 'maxxed', 1e5 - 2000], 'the 3rd cue\'s level 6 gives the Maxxed');
  const own = levelUp({ ...p, owned: [...ids, 'maxxed'] }, s, 'ratchet');
  eq([own.stash.pieces.maxxed, own.profile.owned.length], [15, 4], 'the Maxxed owned already: its 15 pieces instead (levels.alreadyOwned)');
  eq(levelUp(up.profile, { ...up.stash, levels: { ...up.stash.levels, ratchet: 6 }, pieces: { house: 99 } }, 'house').stash.pieces.maxxed, undefined, 'passed before: no more pieces');
  eq(levelUp({ ...p, owned: ids }, st({ house: 6, ironwood: 7, ratchet: 9 }), 'house').profile.owned.includes('maxxed'), true, 'a save that lost the Maxxed gets it back at its next level-up');
  eq([featCount(p, 'tuning'), featName('tuning')], [0, 'Tuningmaxxing'], 'no stash, no count; the feat under its meme name');
  ok('Tuningmaxxing gives the Maxxed');
}
{ // a save from before the cue redesign: each old cue becomes a new cue or coins
  const old = (id, m, more = {}) => readProfile(JSON.stringify({ coins: 100, owned: ['house', id], cue: id, mastery: m ? { [id]: m } : {}, ...more }));
  const got = p => [p.owned[1] ?? null, p.cue, p.coins], t = { xp: 1000, power: 1, spin: 0, aim: 1, paid: 2 };
  eq(got(old('rocket', { ...t, power: 0, spin: 1 })), ['ram', 'ram', 6100], 'Rocket: the Ram and 6,000 back'); eq(old('rocket', { ...t, power: 0, spin: 1 }).mastery.ram, { ...t, power: 0, spin: 1 }, 'with its mastery and tuning');
  eq(got(old('lightning')), ['ironwood', 'ironwood', 5500], 'Lightning Rod: the Ironwood and 5,400 back'); eq(old('lightning', { ...t, power: 0, spin: 1 }).mastery.ironwood, { ...t, power: 0, spin: 0 }, 'a point on Spin, now locked, comes off to place again');
  eq(got(old('noodle')), ['whisper', 'whisper', 100], 'Pool Noodle: the Whisper, same price'); eq(old('noodle', t).mastery.whisper, { ...t, power: 0 }, 'Power is locked on the Whisper');
  eq(got(old('wizard', t)), ['marquise', 'marquise', 100], 'Wizard Staff: the Marquise'); eq(got(old('pencil')), ['surveyor', 'surveyor', 100], 'Giant Pencil: the Surveyor');
  eq(got(old('golden', t)), ['heirloom', 'heirloom', 1000], 'Golden Cue: the Heirloom, its 2 tuning steps back in coins'); eq(old('golden', t).mastery.heirloom, { xp: 1000, power: 0, spin: 0, aim: 0, paid: 0 }, 'and its cue XP kept');
  eq(got(old('crowbar', t)), ['banker', 'banker', 100], 'Crowbar: the Banker'); eq(old('crowbar', t).mastery.banker, { ...t, aim: 0 }, 'Aim is locked on the Banker');
  eq(got(old('periscope')), ['vernier', 'vernier', 100], 'Periscope: the Vernier'); eq(got(old('cactus', t)), ['seer', 'seer', 100], 'Cactus: the Seer');
  eq(old('cactus', t).mastery.seer, { ...t, power: 0 }, 'Power and Spin are locked on the Seer');
  eq(got(old('broomstick')), [null, 'house', 500], 'Broomstick: 400 back, and the House Cue in hand'); eq(got(old('baguette')), [null, 'house', 1000], 'Baguette: 900 back');
  eq(got(old('trombone', t)), [null, 'house', 4000], 'Trombone: 3,000 and its 2 tuning steps back'); eq(old('trombone', t).mastery, {}, 'its cue XP is lost');
  eq(got(old('icicle')), [null, 'house', 8100], 'Icicle: 8,000 back'); eq(got(old('rod')), [null, 'house', 600], 'Fishing Rod: the 500 its feat pays now'); eq(got(old('chopsticks', t)), [null, 'house', 1500], 'Chopsticks: 500 and its tuning steps');
  const all = { xp: 500, coins: 100, owned: ['house', 'rocket', 'broomstick', 'twig'], cue: 'broomstick', mastery: { rocket: t, twig: { xp: 400 }, house: { xp: 300, power: 1, paid: 1 } } }, once = readProfile(JSON.stringify(all));
  eq([once.owned, once.cue, once.coins], [['house', 'ram', 'twig'], 'house', 6500], 'several at once; the cues that stay are kept');
  eq(readProfile(JSON.stringify(once)), once, 'the saved result reads back the same: nothing is paid twice');
  eq(readProfile(JSON.stringify({ coins: 100, owned: ['house'], mastery: { rocket: t } })).coins, 100, 'an old cue that was not owned gives nothing');
  ok('old cues are handed over or refunded');
}

{ // the ledger counts the player's misses, from the ruling: a shot that passes the turn (a miss, a safety, a foul) or
  // loses the rack (Closing Time's third star: a win without one, career/progress.ts stageResult)
  const l = newLedger(), shot = run => ({ pay: { xp: 0, coins: 0 }, run, own: 0 });
  noteShot(l, shot(1), false); noteShot(l, shot(2), false);
  eq(l.misses ?? 0, 0, 'two pots that keep the turn: no miss');
  noteShot(l, shot(0), false); eq(l.misses ?? 0, 0, 'a pot with the Seer\'s eye open: no run, but the turn is kept, so no miss');
  noteShot(l, shot(0), false, false, false, false, true); eq(l.misses, 1, 'a miss: the turn passes');
  noteShot(l, shot(0), true, false, false, false, true); eq(l.misses, 2, 'a foul');
  noteShot(l, shot(3), false, false, false, true); eq(l.misses, 3, 'a pot that lost the rack (the 8 in the wrong pocket)');
  ok('the ledger counts the player\'s misses');
}
{ // the ledger counts the opponent left hooked at the start of its turn: this rack's, and the most in one rack (a boss's dare)
  const l = newLedger();
  noteHook(l); eq(l.hooks, [1, 1], 'once');
  rackOver(l, true, false); eq(l.hooks, [0, 1], 'a new rack counts from none, the most is kept');
  noteHook(l); noteHook(l); eq(l.hooks, [2, 2], 'twice in the second rack');
  rackOver(l, false, false); noteHook(l); eq(l.hooks, [1, 2], 'once in the third: the most stays two');
  ok('the ledger counts the hooks the player leaves, by rack');
}

{ // a quick match's ledger: shots add up, fouls and own balls feed matchPay, Fresh Chalk pays the match pay again
  const l = newLedger();
  noteShot(l, { pay: { xp: 10, coins: 5 }, run: 1, own: 1 }, false);
  noteShot(l, { pay: { xp: 4, coins: 2 }, run: 0, own: 0 }, true, false, false, false, true); // a foul: the turn passes
  eq(l, { shots: { xp: 14, coins: 7 }, run: 0, fouls: 1, own: 1, misses: 1 }, 'two shots: pay summed, the run is the last, a foul counted, and a miss');
  const m = matchPay({ tier: 2, won: true, fouls: 1, ownPotted: 1 });
  eq(settle(l, { tier: 2, won: true, early: false }), { match: m, shots: { xp: 14, coins: 7 }, chalk: null, total: { xp: m.xp + 14, coins: m.coins + 7 } }, 'no chalk: match + shots');
  const twice = settle(l, { tier: 2, won: true, early: false }, (won, p) => (won ? p : { xp: 0, coins: 0 }));
  eq([twice.chalk, twice.total], [m, { xp: 2 * m.xp + 14, coins: 2 * m.coins + 7 }], 'chalk on a win: the match pay twice, the shots once');
  eq(settle(l, { tier: 2, won: false, early: false }, () => ({ xp: 0, coins: 0 })).chalk, null, 'chalk that paid nothing is no line');
  // a cue level's pay bonus (levels.ts cueBonus): on the whole pay, floored, as its own line
  const plain = settle(l, { tier: 2, won: true, early: false }, (won, p) => p), b = settle(l, { tier: 2, won: true, early: false, bonus: { xp: 17, coins: 7 } }, (won, p) => p);
  eq([plain.total, b.cue, b.total], [{ xp: 254, coins: 167 }, { xp: 43, coins: 11 }, { xp: 297, coins: 178 }], 'XP +17% (43.18), coins +7% (11.69), floored, the chalk included');
  eq([plain.cue, settle(l, { tier: 2, won: true, early: false, bonus: { xp: 0, coins: 0 } }).cue], [undefined, undefined], 'no bonus: no line');
  eq(settle(l, { tier: 2, won: false, early: true }).match, { xp: 0, coins: 0 }, 'an early 8 pays no match pay');
  ok('ledger: shots, fouls, own balls and Fresh Chalk');
}

{ // pass and play: the flat pay for the first 3 finished matches of a day, nothing for a match lost on a foul or an early 8
  const flat = { xp: 40, coins: 20 }, play = (p, day, lost = '') => { const r = passPlay(p, day, lost, flat); return [r.mark(p), r.pay, r.note]; };
  let p = readProfile(null), pay, note;
  for (let i = 0; i < 3; i++) { [p, pay, note] = play(p, '2026-11-21'); eq([pay, note], [flat, ''], `match ${i + 1} of the day pays`); }
  eq(p.pp, { day: '2026-11-21', n: 3 }, 'the count is in the profile');
  [p, pay, note] = play(p, '2026-11-21'); eq([pay, note, p.pp.n], [{ xp: 0, coins: 0 }, 'No pay: 3 paid matches a day.', 3], 'the fourth pays nothing');
  [p, pay] = play(p, '2026-11-22'); eq([pay, p.pp], [flat, { day: '2026-11-22', n: 1 }], 'a new day pays again');
  [p, pay, note] = play(p, '2026-11-22', 'a foul'); eq([pay, note, p.pp.n], [{ xp: 0, coins: 0 }, 'No pay: the match ended on a foul.', 1], 'a match lost on a foul pays nothing and is not counted');
  eq(readProfile(JSON.stringify(p)).pp, p.pp, 'the count is read back');
  eq([readProfile(JSON.stringify({ pp: { day: 5, n: 2 } })).pp, readProfile(JSON.stringify({ pp: { day: '2026-11-22', n: 'x' } })).pp], [undefined, { day: '2026-11-22', n: 0 }], 'a damaged count is read safely');
  ok('pass and play pays 3 matches a day');
}
{ // repaid: lessons or stars started again over a damaged file while the profile kept their pay
  eq(readProfile(JSON.stringify({ repaid: ['stars', 'learn'] })).repaid, ['learn', 'stars'], 'read back');
  eq([readProfile(JSON.stringify({ repaid: ['coins', 3, 'learn'] })).repaid, readProfile(JSON.stringify({ repaid: 'learn' })).repaid, readProfile(JSON.stringify({ repaid: [] })).repaid, readProfile(null).repaid], [['learn'], undefined, undefined, undefined], 'read safely');
  ok('the records started again are read back');
}

{ // a match won only on the break: no match pay, no Fresh Chalk spent, the break's pots still paid
  const l = newLedger(); let asked = 0; const chalk = (won, p) => { asked++; return p; };
  noteShot(l, { pay: { xp: 10, coins: 4 }, run: 1, own: 0 }, false, true);
  eq(settle(l, { tier: 1, won: true, early: false, racks: 1 }, chalk), { match: { xp: 0, coins: 0 }, shots: { xp: 10, coins: 4 }, chalk: null, total: { xp: 10, coins: 4 }, note: 'Won on the break: no match pay.' }, 'race to 1 won on the break: the shots only');
  eq(asked, 0, 'Fresh Chalk is not asked, so no charge is spent');
  eq(settle(l, { tier: 1, won: true, early: false, racks: 2 }).match, matchPay({ tier: 1, won: true, fouls: 0 }), 'one of two racks won in play: the win pays');
  noteShot(l, { pay: { xp: 0, coins: 0 }, run: 0, own: 0 }, false, true);
  eq(settle(l, { tier: 1, won: true, early: false, racks: 2 }).note, 'Won on the break: no match pay.', 'both racks on the break: no pay');
  eq(settle(l, { tier: 2, won: false, early: false, racks: 2 }).match, matchPay({ tier: 2, won: false, fouls: 0, ownPotted: 0 }), 'a loss pays as before');
  eq(settle(newLedger(), { tier: 1, won: true, early: false, racks: 1 }).note, undefined, 'a rack the AI handed over pays');
  eq(settle({ ...newLedger() }, { tier: 1, won: true, early: false }).note, undefined, 'no rack count: pays as before');
  const ms = settle(newLedger(), { tier: 7, won: true, early: false, racks: 1 }, (won, p) => p);
  eq([ms.match, ms.chalk, ms.total], [matchPay({ tier: 7, won: true, fouls: 0 }), ms.match, { xp: 8640, coins: 5760 }], 'Fresh Chalk doubles a win against the Masters too');
  const mb = newLedger(); noteShot(mb, { pay: { xp: 13, coins: 5 }, run: 1, own: 0 }, false, true);
  eq(settle(mb, { tier: 7, won: true, early: false, racks: 1 }, (won, p) => p).total, { xp: 13, coins: 5 }, 'and the Masters beaten on the break alone pay the shots only');
  const ran = newLedger(); rackOver(ran, true, true); rackOver(ran, false, true, false);
  const luck = newLedger(); rackOver(luck, true, true); rackOver(luck, true, true, false);
  eq([ran.lucky, luck.lucky], [undefined, true], 'a rack won and not run out is lucky; a rack lost never is');
  eq([settle(ran, { tier: 7, won: true, early: false }).match, settle(luck, { tier: 7, won: true, early: false }).match], [matchPay({ tier: 7, won: true, fouls: 0 }), matchPay({ tier: 6, won: true, fouls: 0 })], 'the Masters: a win with every rack run out pays x10, one with a lucky rack as Legend');
  eq([ran, luck, luck, mb, ran].map((l, i) => settle(l, { tier: i === 2 ? 6 : 7, won: i < 4, early: false, racks: i === 3 ? 1 : undefined }).why), [RAN_OUT, NOT_RUN, undefined, undefined, undefined], 'a Masters win says why it paid x10 or not; not below the Masters, on the break alone or lost');
  eq(settle(luck, { tier: 6, won: true, early: false }).match, matchPay({ tier: 6, won: true, fouls: 0 }), 'below the Masters luck changes nothing');
  ok('a win on the break alone pays no match pay');
}

{ eq(shotPay({ pRef: 0.9, tier: 3, tour: 2 }), { xp: 20, coins: 8 }, 'a tournament final pays its shots x2');
  eq(matchPay({ tier: 3, won: true, fouls: 1, tour: 3 }), { xp: 540, coins: 360 }, 'a match: x its round and frames');
  eq(matchPay({ tier: 3, won: false, ownPotted: 1, fouls: 0, tour: 1.75 }), { xp: 15, coins: 8 }, 'tier before tour, as before the Masters: x(tour x tier) rounds the coins to 7');
  eq(settle(newLedger(), { tier: 3, won: true, early: false, tour: 3 }).match, matchPay({ tier: 3, won: true, fouls: 0, tour: 3 }), 'settle passes the tournament multiplier');
  ok('tournament stakes in the pay');
}
{ const r = { seed: 5, earned: { xp: 300, coins: 150 }, medal: null }, a = runOwe(NEW, r), p = gain(NEW, a.owe).profile, q = a.mark(p);
  eq(a.owe, { xp: 300, coins: 150 }, 'a run pays what it earned');
  eq(runOwe(q, r), null, 'paid once: nothing again, and no save');
  const more = runOwe(q, { ...r, earned: { xp: 1000, coins: 500 } });
  eq(more.owe, { xp: 700, coins: 350 }, 'after a crash or the next match: only the rest');
  eq(runOwe(q, { ...r, seed: 6 }).owe, r.earned, 'a new run (new seed) pays from nothing');
  const champ = runOwe(q, { ...r, medal: [1, 2] }), won = champ.mark({ ...q, trophies: [0, 3, 0, 0] });
  eq([champ.owe, won.trophies[1]], [{ xp: 0, coins: 0 }, 3], 'a trophy saves even with nothing owed, and never lowers a better medal');
  eq(runOwe(champ.mark(q), { ...r, medal: [1, 2] }), null, 'a champion run already in: no save at every launch');
  ok('a tournament run pays once');
}
{ // feats counted in a match: the ledger holds them until the match ends, and the profile takes them then
  const pot = (ids, run = 1, feats = []) => ({ pay: { xp: 1, coins: 1 }, run, own: ids.length, feats, mine: ids });
  eq([hustler({ tier: 2 }), hustler({ tier: 3 }), hustler({ boss: 2.9 }), hustler({ boss: 3 })], [false, true, false, true], 'Hustler or harder: tier 3, or a Rival or boss rated 3.0');
  let l = newLedger();
  for (const id of [1, 2, 3, 4, 5, 6]) noteShot(l, pot([id], 1, id === 2 ? ['bank'] : []), false, false, true);
  eq([l.feats, l.pairs], [{ bank: 1 }, undefined], 'six balls in a turn: no Heater yet, and no 7 for the pair');
  noteShot(l, pot([7]), false, false, true); noteShot(l, pot([8]), false, false, true);
  eq([l.feats, l.pairs], [{ bank: 1, heater: 1 }, 1], 'the seventh ball: Heater once, and the 6 and the 7 are a pair');
  rackOver(l, true, true); eq([l.feats.thirteen, l.pairs, l.turn], [1, 0, undefined], 'a rack that ends counts its pair');
  noteShot(l, pot([6]), false, false, true); noteShot(l, pot([], 0), false, false, true); noteShot(l, pot([7]), false, false, true);
  eq(l.pairs, 0, 'the 6 and the 7 in two turns are no pair');
  eq(l.best, 8, 'the best visit (#329: a run of six, chapter 6\'s theme): the eight balls of the one turn, not the later turns\'');
  { const t = newLedger(); for (const id of [1, 2, 3, 6]) noteShot(t, pot([id], 4), false, false, true); timedOut(t);
    eq([t.run, t.turn, t.fouls, t.shots], [0, undefined, 1, { xp: 4, coins: 4 }], 'a time out (#328): a foul that pays nothing and ends the run and the turn');
    for (const id of [4, 5, 7]) noteShot(t, pot([id], 1), false, false, true);
    eq([t.feats, t.pairs], [undefined, undefined], 'pots after a time out start a new turn: no Heater, no 6 and 7 pair across it'); }
  { const t = newLedger(); noteShot(t, { ...pot([6], 4), held: true }, false, false, true); timedOut(t, true); rackOver(t, false, true);
    eq([t.held, t.shots], [undefined, { xp: 0, coins: 0 }], 'a time out that loses the rack (a third foul): the Six Seven\'s held pay is dropped, as on a losing shot'); }
  noteShot(l, pot([6]), false, false, true); noteShot(l, pot([], 0), true, false, true, true); rackOver(l, false, true);
  eq(l.feats.thirteen, 1, 'a pair in a rack the player loses on their own shot is dropped');
  l = newLedger(); for (const id of [1, 2, 3, 4, 5, 6, 7]) noteShot(l, pot([id]), false);
  eq([l.feats, l.pairs], [undefined, undefined], 'below Hustler neither counts');
  l = newLedger(); l.behind = true; rackOver(l, true, true); l.behind = true; rackOver(l, false, true); l.behind = true; rackOver(l, true, false);
  eq(l.feats, { lives: 1 }, 'Nine Lives: only a rack won from behind against Hustler or harder');
  eq(matchFeats({ ...newLedger(), feats: { kick: 2 } }, { vs: { tier: 6 }, won: true, cue: 'twig' }), { kick: 2, legend: 1, giant: 1 }, 'a win against Legend with the Twig');
  eq(matchFeats(newLedger(), { vs: { tier: 4 }, won: true, cue: 'house' }), {}, 'Shark with another cue: neither');
  eq(matchFeats(newLedger(), { vs: { boss: 6 }, won: true, dry: true }), {}, 'a win on the break alone counts for none');
  eq([matchFeats(newLedger(), { vs: { tier: 7 }, won: true, cue: 'twig', pure: true }), matchFeats(newLedger(), { vs: { tier: 7 }, won: false, pure: true })], [{ legend: 1, giant: 1, purist: 1 }, {}], 'a win against the Masters counts as one against Legend');
  eq([{ tier: 3 }, { tier: 2 }].map(vs => matchFeats(newLedger(), { vs, won: true, pure: true })).concat(matchFeats(newLedger(), { vs: { tier: 3 }, won: false, pure: true }), matchFeats(newLedger(), { vs: { tier: 3 }, won: true })), [{ purist: 1 }, {}, {}, {}], 'Purist: a win against Hustler or harder with the guide off all match');
  eq([matchFeats({ ...newLedger(), down: true }, { vs: { tier: 3 }, won: true }), matchFeats({ ...newLedger(), down: true }, { vs: { tier: 3 }, won: false })], [{ lives: 1 }, {}], 'a 9-ball race won from 2 racks down');
  let p = { ...NEW, open: true };
  p = matchEnd(p, { heater: 1, kick: 3 }, true);
  eq([p.owned.includes('aura'), featCount(p, 'kick'), featCount(p, 'unbeaten'), p.open], [true, 3, 1, undefined], 'the match saves its feats, gives the cue and adds to the streak');
  p = matchEnd(p, {}); eq(featCount(p, 'unbeaten'), 1, 'a win on the break alone leaves the streak');
  p = matchEnd(p, {}, false); eq(featCount(p, 'unbeaten'), 0, 'a loss ends it');
  for (let i = 0; i < 5; i++) p = matchEnd(p, {}, true);
  p = matchEnd(p, {}, false); eq([featCount(p, 'unbeaten'), p.owned.includes('marble')], [5, true], 'five in a row give the Marble, and a later loss leaves it done');
  eq(readProfile(JSON.stringify({ ...NEW, open: true })).open, true, 'a match in play is read back, so a closed app is a loss');
  ok('feats are counted in matches');
}
{ // the Six Seven's pay is held for the end of the rack
  const six = (ids, run = 1) => ({ pay: { xp: 67 * ids.length, coins: 27 * ids.length }, run, own: ids.length, mine: ids, held: true });
  let l = newLedger();
  noteShot(l, six([6]), false, false, true); eq([l.shots, l.held], [{ xp: 0, coins: 0 }, { xp: 67, coins: 27 }], 'the 6: held, not paid yet');
  noteShot(l, six([7]), false, false, true); eq(l.held, { xp: 134, coins: 134 }, 'the 7 in the same turn: each is topped up to 67 coins');
  rackOver(l, false, true); eq([l.shots, l.held], [{ xp: 134, coins: 134 }, undefined], 'the rack ends, lost to the AI\'s own pot of the 8: paid');
  noteShot(l, six([6, 7]), false, false, true); eq(l.held, { xp: 134, coins: 134 }, 'both on one shot');
  noteShot(l, six([], 0), false, false, true, true); rackOver(l, false, true); eq(l.shots, { xp: 134, coins: 134 }, 'a rack lost on the player\'s own shot pays none of it');
  noteShot(l, six([6], 0), false, false, true); noteShot(l, six([7]), false, false, true); rackOver(l, true, true); eq(l.shots, { xp: 268, coins: 188 }, 'the 6 and the 7 in two turns: 27 coins each');
  ok('the Six Seven pays at the end of the rack');
}
{ // the tricks on the controls
  eq([0, 0.04, 0.05, 0.099, 0.101, 0.2, 0.5, 0.92, 0.94, 1].map(ratchet), [0, 0.04, 0.08, 0.08, 0.12, 0.17, 0.45, 0.86, 1, 1], 'Ratchet: a pull lands on the nearest step; under 5% it still cancels');
  eq([STEPS.length, STEPS.every((s, i) => !i || s > STEPS[i - 1])], [10, true], '10 rising steps');
  eq([notch([], 0.33), notch([0.08, 0.33, 0.58], 1), notch([0.08, 0.33, 0.58], 0.33)], [[0.33], [0.33, 0.58, 1], [0.08, 0.58, 0.33]], 'notches: the last 3 pulls, each step once');
  assert(Math.abs(overdrive(5 / 6, true) - 1) < 1e-9, 'Ram: 100% sits at five sixths of the pull'); eq([overdrive(1, true), overdrive(1, false), overdrive(0.5, false)], [1.2, 1, 0.6], 'the full pull is 120%; 100% on the break and with the cue raised');
  eq([ramOwes(false, 1.1, false), ramOwes(true, 0.8, false), ramOwes(true, 1.1, false), ramOwes(true, 1, true), ramOwes(false, 1, false)], [true, false, true, true, false], 'a strike past 100% owes a blind shot; the next strike that is no break pays it off, or owes again');
  eq([readProfile(JSON.stringify({ ...NEW, ram: true })).ram, readProfile(JSON.stringify({ ...NEW, ram: 1 })).ram], [true, undefined], 'the owed shot is saved');
  ok('tricks on the controls');
}
{ // trickFor: the cue trick of one rack, against the wiring App.tsx had before it (old = those lines, kept here as the oracle)
  const g8 = { ...newGame(8), phase: 'play', hand: null, solids: 0, balls: [1, 2, 8, 9, 10] }, g9 = { ...newGame(9), phase: 'play', hand: null, balls: [1, 2, 9] };
  const recs = [{ ...newRec(), first: 1, railAfter: false }, { ...newRec(), first: 1, railAfter: true, pots: [{ id: 1, pocket: 3 }] }, { ...newRec(), first: 9, railAfter: true }, { ...newRec(), first: -1 }, { ...newRec(), first: 8, railAfter: true, pots: [{ id: 8, pocket: 5 }] }];
  const old = (own) => { // App.tsx at dev a420720: refs, then the ruling branch, powerOf, dark and the HUD ternary
    const vs = !!own, o = { soft: newSoft(), softened: false, pulled: 0, sunk: [0, 0], flukes: { left: 2 }, omen: newOmen(), past: { ...newPast(), was: null }, brake: newBrake(), again: true, blind: own === 'ram' };
    const free = vs && own === 'nonchalant', ram = vs && own === 'ram', marble = vs && own === 'marble';
    return { o,
      rule: (s, rec, pushOut) => {
        let next = free && s.turn === 0 ? whatever(s, rec, pushOut) : judge(vs && s.turn === 1 && o.softened ? afterSoft(s) : s, rec, pushOut);
        if (vs && s.turn === 1) o.softened = false;
        if (marble) noteSunk(o.sunk, s, rec, next);
        if (vs && s.turn === 0 && own === 'whisper') { const had = o.soft.left; next = softHands(o.soft, o.pulled, s, rec, next, pushOut); o.softened = o.soft.left < had; }
        return next;
      },
      power: (pull, s, elev) => (ram && s.turn === 0 ? overdrive(pull, s.phase !== 'break' && elev < 4) : o.brake.armed && s.turn === 0 ? Math.min(0.7, pull) : pull),
      dark(pull, s, elev) { return s.turn === 0 && (free || o.past.blind || (ram && ((o.blind && s.phase !== 'break') || this.power(pull, s, elev) > 1))); },
      line: (rules, ledger, hard) => (ledger.aura ? auraLine(ledger.aura) : ram && o.blind && rules.phase !== 'break' ? { text: 'Guide off', label: 'Overdrive: this shot has the aim guide off' } : vs && own === 'whisper' ? softLine(o.soft) : marble ? mogLine(mogLead(rules, o.sunk)) : vs && own === 'maxxed' ? maxLine(o.again) : free && hard ? flukeLine(o.flukes) : vs && own === 'seer' ? omenLine(o.omen) : vs && own === 'hindsight' ? pastLine(o.past) : vs && own === 'airbrake' ? brakeLine(o.brake) : null),
    };
  };
  for (const own of [undefined, 'house', 'whisper', 'nonchalant', 'marble', 'ram', 'maxxed', 'seer', 'hindsight', 'airbrake', 'ratchet']) {
    const t = trickFor(own, 'aim', own === 'ram'), a = old(own);
    let seed = 7; const pickOf = a => a[(seed = (seed * 48271) % 2147483647) % a.length]; // a seeded walk of turns, shots, push-outs and pulls
    for (let n = 0; n < 400; n++) {
      const s = { ...pickOf([g8, g9, g9, { ...g8, phase: 'break' }]), turn: pickOf([0, 0, 1]), fouls: [1, 1] }, r = pickOf(recs), push = pickOf([false, false, false, true]), pull = pickOf([0.1, 0.15, 0.6, 1]);
      t.k.pulled = a.o.pulled = pull;
      eq(t.rule(s, r, push), a.rule(s, r, push), `${own}: the ruling`);
      eq([t.k.soft, t.k.softened, t.k.sunk], [a.o.soft, a.o.softened, a.o.sunk], `${own}: the state the ruling leaves`);
      for (const elev of [0, 5]) eq([t.power(pull, s, elev), t.dark(pull, s, elev)], [a.power(pull, s, elev), a.dark(pull, s, elev)], `${own}: power and guide`);
      for (const aura of [undefined, { run: 2, owed: false }]) for (const hard of [false, true]) eq(t.line(s, { ...newLedger(), aura }, hard), a.line(s, { ...newLedger(), aura }, hard), `${own}: the HUD line`);
    }
  }
  const m = trickFor('maxxed', 'aim', false); m.strike(0.5, g8, 'aim', 0.5); eq([m.k.again, m.k.visit], [true, 1], 'Maxxed: the same pick keeps the second pick');
  m.strike(0.5, g8, 'spin', 0.5); eq([m.k.again, m.k.from, m.line(g8, newLedger(), false).text], [false, 'spin', '○'], 'a changed pick after the break spends it');
  m.turn('power'); eq([m.k.visit, m.k.from], [0, 'power'], 'a new turn');
  const b = trickFor('maxxed', 'aim', false); b.strike(0.5, { ...g8, phase: 'break' }, 'spin', 0.5); eq(b.k.again, true, 'the pick before the break is free');
  const r = trickFor('ram', 'aim', false); r.strike(1, { ...g8, phase: 'break' }, 'aim', 1.2); eq(r.k.owed, false, 'Ram: a break owes nothing');
  r.strike(1, g8, 'aim', 1.2); eq([r.k.owed, r.dark(0.1, g8, 0), r.line(g8, newLedger(), false).text], [true, true, 'Guide off'], 'past 100% owes a shot with no guide');
  eq([trickFor('ram', 'aim', false).dark(0.9, g8, 0), trickFor('ram', 'aim', false).dark(0.9, g8, 0, 0.5)], [true, false], 'Ram: a pull past 100% has no guide, but not when a power limit holds it at 50% (Soft Touch: no Overdrive)');
  const k = trickFor('ratchet', 'aim', false); k.strike(0.33, g8, 'aim', 0.33); k.strike(1, g8, 'aim', 1); eq(k.rail(p => p, () => 0).marks(), [0.33, 1], 'Ratchet: the rail notches the pulls');
  k.rack('aim'); eq(k.rail(p => p, () => 0).marks(), [], 'a new rack clears them');
  const w = trickFor('seer', 'aim', false); w.k.omen.plain = true; w.k.omen.left = 0; w.k.sunk[0] = 3; w.rack('spin');
  eq([w.k.omen.plain, w.k.omen.left, w.k.sunk, w.k.from], [true, 3, [0, 0], 'spin'], 'a new rack: fresh uses, the Seer\'s price carried over');
  const ab = trickFor('airbrake', 'aim', false), rail = ab.rail(p => ab.power(p, g8, 0), () => 0); ab.k.brake.armed = true; eq([rail.shown(1), rail.marks()], [0.7, [0.7]], 'Airbrake: armed, 70% at most, marked on the rail');
  eq([trickFor('whisper', 'aim', false).rail(p => p, () => 1).marks(), trickFor('house', 'aim', false).rail(p => p, () => 0), trickFor(undefined, 'aim', false).line(g8, newLedger(), true)], [[], {}, null], 'no marks on the opponent\'s turn; a plain cue has no rail props and no line');
  ok('trickFor matches the old wiring');
}
{ // the Aura's run lives in the profile between matches
  let p = { ...NEW, owned: ['house', 'aura'], cue: 'aura' };
  p = matchEnd(p, {}, true, { run: 4, owed: false }); eq(p.aura, { run: 4, owed: false }, 'a settled match saves the run');
  eq([matchEnd(p, {}, undefined, { run: 4, owed: false }) === p, matchEnd(p, {}).aura], [true, { run: 4, owed: false }], 'the same run writes nothing; a match below Hustler leaves it');
  eq(matchEnd(p, {}, false).aura, { run: 0, owed: true }, 'a match that was left ends it');
  eq([select(p, 'house').aura, select({ ...p, aura: { run: 0, owed: false } }, 'house').aura, matchEnd({ ...p, cue: 'house' }, {}, false).aura], [{ run: 0, owed: true }, { run: 0, owed: false }, { run: 4, owed: false }], 'choosing another cue ends a run; with another cue in hand a loss does not');
  eq([readProfile(JSON.stringify(p)).aura, readProfile(JSON.stringify({ ...p, aura: { run: -3, owed: 'yes' } })).aura, readProfile(JSON.stringify({ ...p, aura: 5 })).aura], [{ run: 4, owed: false }, { run: 0, owed: false }, undefined], 'read defensively');
  eq([auraLine({ run: 0, owed: false }).text, auraLine({ run: 3, owed: false }).text, auraLine({ run: 0, owed: true }).text], ['x1', 'x1.75', 'x0'], 'the HUD shows what the next pot pays');
  ok('the Aura keeps its run');
}
{ // the Nonchalant's Whatever: no pocket to call
  const s = { ...newGame(8), phase: 'play', hand: null, solids: 0, balls: [1, 2, 8, 9, 10] }, pot = { ...newRec(), first: 1, railAfter: true, pots: [{ id: 1, pocket: 3 }] };
  eq([judge(s, pot).turn, whatever(s, pot).turn, whatever(s, pot).foul, whatever(s, pot).callAll], [1, 0, false, true], 'a ball of the player\'s in any pocket keeps the turn, and the setting stays for the opponent');
  const last = { ...s, balls: [8, 9, 10] }, eight = { ...newRec(), first: 8, railAfter: true, pots: [{ id: 8, pocket: 5 }] };
  eq([judge(last, eight).winner, whatever(last, eight).winner, whatever(s, { ...eight, first: 1 }).winner], [1, 0, 1], 'on the 8 any pocket wins; the 8 potted early still loses');
  eq(whatever(s, { ...pot, pots: [{ id: 9, pocket: 3 }] }).turn, 1, 'a ball of the opponent\'s does not keep the turn');
  ok('the Nonchalant calls no pocket');
}
{ // the Seer's Omen: the shot is played ahead, and gold says it pots
  const [hx, hy] = HOLES[0], k = Math.SQRT1_2, at = d => ({ x: hx + d * k, y: hy + d * k, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }); // on the 45 degree line out of a corner pocket
  const B = [at(0.9), at(0.3), { ...at(0.9), y: P.W - 0.2 }], ids = [0, 1, 9], s = { ...newGame(9), phase: 'play', hand: null, balls: [1, 9] }, ang = -3 * Math.PI / 4, go = (speed, st = s, a = ang) => ahead(B, ids, st, { ang: a, speed, a: 0, b: 0 }, CUE);
  const pot = go(1); eq([pot.r.pots.map(p => p.id), pot.next.turn, gold(s, pot), B[0].vx, B[1].on], [[1], 0, true, 0, true], 'a straight pot of the 1 is gold, and the table is not touched');
  eq([gold(s, go(0.3)), gold(s, go(2)), gold(s, go(1, s, ang + Math.PI)), gold(s, null)], [false, false, false, false], 'not a shot that stops short, not a scratch, not a shot that pots nothing, not one that never ends');
  const in8 = { ...newGame(8), phase: 'play', hand: null, solids: 0, balls: [1, 9], call: 0 };
  eq([gold(in8, go(1, in8)), gold({ ...in8, solids: 1 }, go(1, { ...in8, solids: 1 })), gold({ ...in8, call: 3 }, go(1, { ...in8, call: 3 }))], [true, false, false], '8-ball: a ball of the player\'s in the called pocket, not a ball of the opponent\'s, not another pocket');
  eq([omenLine(newOmen()).text, omenLine({ ...newOmen(), left: 1 }).text, newOmen(true).plain], ['●●●', '●○○', true], 'the HUD shows 3 pips; the price owed goes over to the next rack');
  ok('the Seer sees a pot');
}
{ // the Hindsight's Take back: which rulings on the player's shot stop the game and ask
  const s = { ...newGame(8), phase: 'play', hand: null, solids: 0, balls: [1, 2, 8, 9, 10], call: 3 }, hit = { ...newRec(), first: 1, railAfter: true }, of = r => hindsight(judge(s, r), 0);
  eq([of({ ...hit, pots: [{ id: 1, pocket: 3 }] }), of(hit), of({ ...hit, first: 9 }), of({ ...hit, pots: [{ id: 8, pocket: 3 }] })], ['keep', 'ask', 'ask', 'ask'], 'a pot can be taken back until the next pull; a miss, a foul and a lost rack ask');
  const last = { ...s, balls: [8, 9, 10] }; eq(hindsight(judge(last, { ...hit, first: 8, pots: [{ id: 8, pocket: 3 }] }), 0), 'no', 'a shot that wins the rack is not taken back');
  eq([pastLine(newPast()).text, pastLine({ left: 0, blind: true }).text, pastLine({ left: 0, blind: false }).dim], ['●', 'Guide off', true], 'the HUD: 1 pip, and no guide on the shot in its place');
  ok('the Hindsight asks');
}
{ // the Airbrake's Brake: the copy of the table for the frame on screen
  const fr = (x, first = 1, more = {}) => ({ B: [{ x, y: 0.5, on: true, ...more }], m: [], fx: [], rec: { ...newRec(), first } }), frames = [fr(0.1, -1), fr(0.2), fr(0.3), fr(0.4)];
  eq([brakeAt(frames, 0)?.B[0].x, brakeAt(frames, 2)?.B[0].x, brakeAt(frames, 3), brakeAt(frames, 9), brakeAt([], 0)], [0.4, 0.2, null, null, null], 'the newest frame less the ones that wait; a tap before the first hit does nothing');
  eq([brakeAt([fr(0.3, 1, { z: 0.01 })], 0), brakeAt([fr(0.3, 1, { on: false })], 0)], [null, null], 'not in the air, and not when the cue ball is down');
  eq([brakeLine(newBrake()).text, brakeLine({ ...newBrake(), armed: true }).text, brakeLine({ ...newBrake(), left: 0, live: true }).text, brakeLine({ ...newBrake(), left: 0 }).dim], ['●', 'Armed', 'Tap to stop', true], 'the HUD says what the brake waits for');
  ok('the Airbrake finds the frame on screen');
}
{ // the Whisper's Soft hands: twice a rack a soft shot needs no cushion after the hit
  const s = { ...newGame(9), phase: 'play', hand: null, balls: [1, 2, 9] }, tap = { ...newRec(), first: 1, railAfter: false }, w = newSoft();
  const foul = judge(s, tap); eq([foul.foul, foul.hand], [true, 'any'], 'no cushion after the hit is a foul');
  eq([softHands(w, 0.16, s, tap, foul).foul, softHands(w, 0.1, s, tap, foul, true).foul, softHands(w, 0.1, { ...s, phase: 'break' }, tap, foul).foul, w.left], [true, true, true, 2], 'not above 15% of the pull, not on a push-out, not on the break');
  const wrong = { ...tap, first: 2 }; eq([softHands(w, 0.1, s, wrong, judge(s, wrong)).foul, softHands(w, 0.1, s, { ...tap, first: -1 }, judge(s, { ...tap, first: -1 })).foul, w.left], [true, true, 2], 'a legal ball must still be hit first');
  const fine = { ...tap, railAfter: true }; softHands(w, 0.1, s, fine, judge(s, fine)); eq(w.left, 2, 'a shot that needs no saving spends no use');
  const ok1 = softHands(w, 0.15, s, tap, foul); eq([ok1.foul, ok1.turn, ok1.hand, { ...w }, softLine(w).text], [false, 1, false, { left: 1, turn: 0, at: 0 }, '●○'], 'a soft tap up to a ball: a legal safety, one use spent');
  w.turn++; eq([softCan(w), softHands(w, 0.1, s, tap, foul).foul, softLine(w).dim], [false, true, true], 'never on 2 of the player\'s turns in a row');
  w.turn++; eq([softCan(w), softHands(w, 0.1, s, tap, foul).foul, w.left], [true, false, 0], 'the turn after that it acts again');
  w.turn += 2; eq([softCan(w), softHands(w, 0.1, s, tap, foul).foul, softLine(w).text], [false, true, '○○'], 'twice a rack');
  // 9-ball: the opponent's foul on the shot straight after leaves its count of fouls in a row as it was
  const ai = { ...s, turn: 1, fouls: [0, 2] }, miss = { ...newRec(), first: -1 };
  eq([judge(ai, miss).phase, judge(afterSoft(ai), miss).phase, judge(afterSoft(ai), miss).fouls[1], judge(afterSoft(ai), fine).fouls[1]], ['over', 'play', 2, 0], 'a third foul there does not lose the rack; a legal shot clears the count as usual');
  ok('the Whisper\'s Soft hands');
}
{ // the Marble's Mog: 8 in every stat when ahead on balls potted this rack, 2 when behind, 5 when tied
  eq([mog(2), mog(0), mog(-1)], [{ power: 8, spin: 8, aim: 8 }, { power: 5, spin: 5, aim: 5 }, { power: 2, spin: 2, aim: 2 }], 'ahead, tied, behind');
  const open = { ...newGame(8), phase: 'play', solids: -1 }, sunk = [0, 0], pots = (...ids) => ({ ...newRec(), pots: ids.map(id => ({ id, pocket: 0 })) });
  noteSunk(sunk, open, pots(3, 0), { ...open, foul: true }); noteSunk(sunk, { ...open, turn: 1 }, pots(9, 10), open);
  eq([sunk, mogLead(open, sunk)], [[1, 2], -1], '8-ball before the groups are set: every ball counts for the player who potted it, the cue ball for none');
  eq([mogLead({ ...open, solids: 0, balls: [1, 2, 8, 9, 10, 11] }, sunk), mogLead({ ...open, solids: 1, balls: [1, 2, 8, 9, 10, 11] }, sunk)], [1, -1], 'groups set: each group\'s balls off the table, whoever potted them');
  const nine = { ...newGame(9), phase: 'play' }, n9 = [0, 0];
  noteSunk(n9, nine, pots(1, 2), nine); noteSunk(n9, { ...nine, turn: 1 }, pots(3), { ...nine, foul: true });
  eq([n9, mogLead(nine, n9), mogLine(1).text, mogLine(-2).text, mogLine(0)], [[2, 0], 2, 'Mogging +3', 'Mogged −3', null], '9-ball: a ball counts for the player who potted it with no foul');
  ok('the Marble\'s Mog');
}
{ // the Maxxed's Statmaxxing: the picked stat is 10, the other two are 5
  eq([maxStats(), maxStats('power'), maxStats('spin')], [{ power: 5, spin: 5, aim: 10 }, { power: 10, spin: 5, aim: 5 }, { power: 5, spin: 10, aim: 5 }], 'with no pick, Aim');
  eq([nextPick(), nextPick('power'), nextPick('spin')], ['power', 'spin', 'aim'], 'the button steps through the three');
  const p = { ...NEW, owned: ['house', 'maxxed'], maxxed: 'spin' }, s = { ...readStash(null), levels: { house: 3 } };
  eq([cueStats(p, s, 'maxxed'), cueStats(p, s, 'house').power, cueStats(NEW, s, 'maxxed').aim], [{ power: 5, spin: 10, aim: 5 }, CUES.house.power + 1, 10], 'the card and the lessons show the last pick; another cue shows its level');
  eq([readProfile(JSON.stringify(p)).maxxed, readProfile(JSON.stringify({ ...p, maxxed: 'luck' })).maxxed], ['spin', undefined], 'the pick is saved and read defensively');
  ok('the Maxxed\'s Statmaxxing');
}
{ // the saved profile on the phone: a damaged save is never written over unasked (expo-file-system faked as in daily.test.mjs)
  const disk = new Map(); globalThis.__DEV__ = false; globalThis.__disk = disk;
  const fake = `export const Paths = { document: '' }; const d = globalThis.__disk;
    export class File { constructor(_, n) { this.n = n } get exists() { return d.has(this.n) } textSync() { if (!d.has(this.n)) throw Error('none'); return d.get(this.n) }
      writeSync(t) { const f = globalThis.__fail; if (typeof f === 'function' ? f(this.n) : f === this.n) throw Error('disk full'); d.set(this.n, t) } delete() { d.delete(this.n) } moveSync(to) { d.set(to.n, this.textSync()); d.delete(this.n) } }`;
  const { registerHooks } = await import('node:module');
  registerHooks({ resolve: (s, c, next) => (s === 'expo-file-system' ? { url: `data:text/javascript,${encodeURIComponent(fake)}`, shortCircuit: true }
    : next(/^\.\.?\//.test(s) && !/\.(ts|mjs|js)\b/.test(s) ? `${s}.ts` : s, c)) }); // src/progress.ts imports without the extension, as the app does
  const { loadProfile } = await import('./save.ts');
  let fresh = 0; const app = () => import(`../progress.ts?${++fresh}`); // a new launch: the profile is loaded again
  eq(loadProfile(), { data: readProfile(null), damaged: false }, 'no file: a new profile, safe to save');
  disk.set('profile.json', '{"xp":12'); disk.set('profile.bak.json', '{oops');
  eq(loadProfile(), { data: readProfile(null), damaged: true }, 'a damaged profile and backup: damaged, do not save over them');
  const hurt = await app();
  eq([hurt.profileDamaged(), hurt.keep({ ...hurt.profile(), coins: 9 }), hurt.profile().coins], [true, false, 0], 'keep refuses, and the profile in memory stays');
  eq([disk.get('profile.json'), disk.get('profile.bak.json'), disk.has('profile.new.json')], ['{"xp":12', '{oops', false], 'the damaged files are still there to recover');
  hurt.award({ xp: 50, coins: 5 }); eq([hurt.profile().xp, disk.get('profile.json')], [0, '{"xp":12'], 'a match pay is not saved over them either');
  eq([hurt.resetProfile(), hurt.profileDamaged(), readProfile(disk.get('profile.json'))], [true, false, readProfile(null)], 'the player chose to start again: a new profile is saved');
  eq([hurt.keep({ ...hurt.profile(), coins: 9 }), (await app()).profile().coins], [true, 9], 'and saves go ahead from it');
  ok('a damaged saved profile is kept until the player starts again');
}
{ // a profile save that fails: nothing reports a pay, cue or rating as saved, and the profile in memory stays as on disk
  const disk = globalThis.__disk; disk.clear(); // the fake file system of the block above
  const a = await import('../progress.ts?fail'), was = a.profile();
  globalThis.__fail = 'profile.new.json';
  eq([a.keep({ ...was, coins: 9 }), a.profile()], [false, was], 'keep: false, the profile unchanged');
  const g = a.award({ xp: 500, coins: 5 }, 'house');
  eq([g.saved, g.drops, a.profile()], [false, [], was], 'award: not saved, and no level-up, coins or drops kept');
  eq([a.unlockCue('surveyor'), a.profile().owned], [false, ['house']], 'unlockCue: not saved');
  eq([a.maxPick('spin'), a.profile().maxxed], [false, undefined], 'maxPick: not saved');
  eq([a.ramOwed(true), a.profile().ram], [false, undefined], 'ramOwed: not saved');
  eq([a.featsDone({ heater: 1 }, true), a.profile().owned], [{ saved: false, drops: [] }, ['house']], 'featsDone: not saved, so no new cue to show, nor its diamonds');
  eq(a.rivalDone(8, true, 7, 'even'), { from: was.rival[8].rating, to: was.rival[8].rating, saved: false }, 'rivalDone: not saved, the rating stays');
  globalThis.__fail = undefined;
  eq([a.award({ xp: 500, coins: 5 }).saved, a.profile().xp, readProfile(disk.get('profile.json')).xp], [true, 500, 500], 'the next save goes ahead');
  eq([a.unlockCue('surveyor'), a.unlockCue('surveyor'), a.maxPick('spin'), a.ramOwed(true)], [true, true, true, true], 'saved, or nothing to save');
  const r = a.rivalDone(8, true, 7, 'even');
  eq([r.saved, r.to > r.from, a.featsDone({ heater: 1 }, true)], [true, true, { saved: true, drops: [{ kind: 'cue', id: 'aura', n: 1, rarity: CUES.aura.rarity }, { kind: 'diamonds', n: 15 }] }], 'a saved rating moves, a saved feat shows its cue (a drop, a tile on the card) and its diamonds');
  ok('a failed profile save is reported, and nothing is kept as if saved');
  // a live match's pay (#253): the play pieces go to the cue the player holds, whatever stats the match played
  a.keep(select(unlock(a.profile(), 'ironwood'), 'ironwood'));
  const live = a.awardLive('AB12CD34', { xp: 350, coins: 10 });
  eq([live.saved, a.stash().pieces, a.stash().meter, live.drops.filter(d => d.kind === 'piece')], [true, { ironwood: 1 }, { ironwood: 50 }, [{ kind: 'piece', id: 'ironwood', n: 1, rarity: CUES.ironwood.rarity }]], 'the held cue gets the piece, a drop for the card');
  ok('a live match\'s play pieces go to the held cue');
}
{ // what a strike saves, as the next launch reads it, and a friend cup's prize
  const disk = globalThis.__disk; disk.clear();
  let fresh = 0; const app = () => import(`../progress.ts?left${++fresh}`);
  const won = a => [featCount(a.profile(), 'unbeaten'), a.profile().open];
  let a = await app(); a.featsDone({}, true); a.featsDone({}, true); a.matchLeft();
  eq(won(a), [2, undefined], 'two wins, and a launch with no match open takes nothing');
  a.matchOpen(); a = await app(); eq(won(a), [2, true], 'the app closed after a strike: the match is still open in the save');
  a.matchLeft(); eq(won(await app()), [0, undefined], 'the launch after it scores that match as left: the streak is over, once');
  a.ramOwed(true); a = await app(); eq(a.profile().ram, true, 'the Ram\'s shot with no guide is still owed after a relaunch');
  a.ramOwed(false); eq((await app()).profile().ram, undefined, 'and paid off stays paid off');
  const coins = a.profile().coins; eq([a.payCup('AB12CD34', { xp: 0, coins: 40 }).saved, (await app()).profile().coins - coins], [true, 40], 'a friend cup pays its prize'); // that it pays once: progress.prop
  ok('a match left by closing the app is a loss, the Ram\'s debt outlives the app, and a cup pays');
}
{ // the player's cue in a match against the AI: its own level when owned; a loaned cue (not owned) plays at level 1, stats and dials
  const disk = globalThis.__disk; disk.clear();
  const at = async (owned, n) => { disk.set('profile.json', JSON.stringify({ ...NEW, owned, maxxed: 'aim' })); disk.set('stash.json', JSON.stringify({ ...readStash(null), levels: { maxxed: 10 } })); const a = await import(`../progress.ts?level${n}`); return [a.ownLevel('maxxed'), a.ownStats('maxxed', true).power]; };
  eq([await at(['house', 'maxxed'], 1), await at(['house'], 2)], [[10, 6], [1, 5]], 'owned: level 10 and its other stats at 6; loaned: level 1 and 5');
  ok('a loaned cue plays at level 1');
}
{ // the web's first-run match (App.tsx intro) is for a fresh player only: no XP and no Career try saved (#390)
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const at = async (xp, career, n) => { disk.set('profile.json', JSON.stringify({ ...NEW, xp, starter: true })); disk.set('stash.json', JSON.stringify({ ...readStash(null), career })); return (await import(`../progress.ts?first${n}`)).firstRun(); };
  const none = { stars: {}, fails: {}, out: [] }, live = { id: 'club-1', score: [0, 0], table: {} };
  eq([await at(0, none, 1), await at(40, none, 2)], [true, false], 'no XP and no Career: the first-run match; XP: not');
  eq([await at(0, { ...none, live }, 3), await at(0, { ...none, fails: { 'club-1': 1 } }, 4), await at(0, { ...none, out: ['club-1'] }, 5), await at(0, { ...none, stars: { 'club-1': 1 } }, 6)], [false, false, false, false], 'a Career match in play, a failed try, a stage sat out or passed: the player is past the first run, so a relaunch goes to Play');
  ok('the first-run match only for a fresh player');
}
{ // the stash on the phone (src/progress/stash.ts): loaded once like the profile, and a damaged one is never saved over unasked
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), S = (diamonds, paid) => ({ ...readStash(null), diamonds, paid });
  let fresh = 0; const app = () => import(`../progress.ts?stash${++fresh}`);
  const a = await app();
  eq([a.stash(), a.damagedSaves(), a.profileDamaged()], [readStash(null), { profile: false, stash: false }, false], 'no stash file: a new stash, safe to save');
  disk.set('profile.json', JSON.stringify({ ...NEW, xp: 900, coins: 40 })); disk.set('stash.json', '{"diamonds":7'); disk.set('stash.bak.json', '{oops');
  const hurt = await app();
  eq([hurt.damagedSaves(), hurt.profileDamaged(), hurt.profile().xp], [{ profile: false, stash: true }, true, 900], 'a damaged stash: the saves count as damaged, the profile reads');
  eq([hurt.keep({ ...hurt.profile(), coins: 9 }), disk.get('profile.json'), disk.get('stash.json')], [false, JSON.stringify({ ...NEW, xp: 900, coins: 40 }), '{"diamonds":7'], 'play saves nothing over it, the profile neither (the Home alert says so)');
  eq([hurt.resetProfile(), hurt.damagedSaves(), readStash(disk.get('stash.json')), readProfile(disk.get('profile.json')).xp], [true, { profile: false, stash: false }, { ...readStash(null), paid: 4 }, 900], 'start again: a new stash, its paid mark at the kept profile\'s level 4, the good profile kept');
  eq(disk.has('profile.bak.json'), false, 'and not written again (a write would leave a backup)');
  eq(hurt.keep({ ...hurt.profile(), coins: 9 }), true, 'and saves go ahead');
  eq([hurt.award({ xp: 10, coins: 0 }).drops, hurt.stash().diamonds], [[], 0], 'the lost stash paid the diamonds of the levels the profile kept: they do not pay again (#390)');
  disk.set('stash.json', JSON.stringify({ diamonds: 12, paid: 4 })); hurt.reloadProfile();
  eq(hurt.stash().diamonds, 12, 'a pull wrote the files: the stash is read again with the profile');
  // Start again over a damaged profile beside a good stash: the stash is not rewritten, so its write cannot hold the reset back
  const good = JSON.stringify({ diamonds: 30, paid: 9 });
  disk.clear(); disk.set('profile.json', '{"xp":12'); disk.set('stash.json', good); globalThis.__fail = 'stash.new.json';
  const p = await app();
  eq([p.damagedSaves(), p.resetProfile(), p.damagedSaves(), readProfile(disk.get('profile.json')), disk.get('stash.json'), p.stash().diamonds], [{ profile: true, stash: false }, true, { profile: false, stash: false }, readProfile(null), good, 30], 'the profile new, the good stash kept as it is');
  globalThis.__fail = undefined; eq(p.resetProfile(), true, 'nothing damaged now: nothing to do');
  eq(disk.has('stash.bak.json'), false, 'the good stash was never written again (a write would leave a backup)');
  eq([p.award({ xp: 250, coins: 0 }).drops, p.stash()], [[], S(30, 9)], 'started again: level 2 was paid before, so its diamonds do not pay twice');
  // a Start again whose write fails: the file is still unreadable, so it stays damaged and the Home alert stays
  disk.clear(); disk.set('profile.json', '{"xp":12'); disk.set('stash.json', '{oops'); globalThis.__fail = n => n.endsWith('.new.json');
  const f = await app();
  eq([f.resetProfile(), f.damagedSaves(), f.profileDamaged(), disk.get('profile.json'), disk.get('stash.json')], [false, { profile: true, stash: true }, true, '{"xp":12', '{oops'], 'not saved: both still damaged, nothing written over them');
  globalThis.__fail = 'stash.new.json';
  eq([f.resetProfile(), f.damagedSaves()], [false, { profile: false, stash: true }], 'the profile saved, the stash not: only the stash stays damaged');
  globalThis.__fail = undefined;
  eq([f.resetProfile(), f.damagedSaves()], [true, { profile: false, stash: false }], 'tried again: both saved');
  ok('a damaged stash is kept until the player starts again');
}
{ // a level-up pays diamonds into the stash, saved with the pay: the two files never part
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), S = (diamonds, paid) => ({ ...readStash(null), diamonds, paid, casesPaid: paid }); // the level cases' mark moves with the level (none paid below 5)
  let fresh = 0; const app = () => import(`../progress.ts?pays${++fresh}`), onDisk = () => [readProfile(disk.get('profile.json') ?? null).xp, readStash(disk.get('stash.json') ?? null)];
  const a = await app();
  eq([a.award({ xp: 100, coins: 0 }).saved, disk.has('stash.json')], [true, false], 'no level-up: the stash is not written');
  const up = a.award({ xp: 150, coins: 0 });
  eq([up.saved, a.stash(), onDisk()], [true, S(4, 2), [250, S(4, 2)]], 'level 2: +4 diamonds (the table), saved with the XP');
  eq(up.drops, [{ kind: 'diamonds', n: 4 }], 'and says so for the card: a drop');
  globalThis.__fail = 'stash.new.json';
  const lost = a.award({ xp: 250, coins: 0 });
  eq([lost.saved, a.profile().xp, a.stash(), onDisk()], [false, 250, S(4, 2), [250, S(4, 2)]], 'the stash not saved: the profile goes back, nothing kept, the card shows no pay');
  globalThis.__fail = undefined;
  disk.set('profile.json', JSON.stringify({ ...readProfile(disk.get('profile.json')), xp: 500 })); // a crash after the profile was saved: level 3, the stash at 2
  const b = await app();
  const owed = b.award({ xp: 10, coins: 0 });
  eq([owed.saved, owed.drops, onDisk()], [true, [{ kind: 'diamonds', n: 4 }], [510, S(8, 3)]], 'the next pay pays the level the crash left owed, and the card says it');
  eq([b.award({ xp: 10, coins: 0 }).saved, onDisk()[1]], [true, S(8, 3)], 'and never again');
  globalThis.__fail = 'profile.new.json';
  const first = b.award({ xp: 300, coins: 0 }); // level 4
  eq([first.saved, onDisk()], [false, [520, S(8, 3)]], 'the profile is saved first: when it fails, the stash is not written either');
  let writes = 0; globalThis.__fail = n => n === 'stash.new.json' || (n === 'profile.new.json' && ++writes > 1); // the stash fails, then putting the profile back fails too
  const both = b.award({ xp: 300, coins: 0 });
  eq([both.saved, both.drops, b.profile().xp, onDisk()], [true, [], 820, [820, S(8, 3)]], 'the profile cannot go back: its pay is held and said saved (or the caller pays its record again); the level\'s diamonds stay owed');
  globalThis.__fail = undefined;
  eq([b.award({ xp: 1, coins: 0 }).saved, onDisk()[1]], [true, S(12, 4)], 'and go out at the next pay');
  disk.set('stash.json', JSON.stringify({ diamonds: 15, paid: 4, pieces: { a: 2 }, case: 7 })); // a later app's fields
  const c = await app(); c.award({ xp: 2000, coins: 0 });
  eq(JSON.parse(disk.get('stash.json')).pieces, { a: 2 }, 'a level-up writes back the stash fields this app does not know');
  eq(JSON.parse(disk.get('stash.json')).case, 7, 'all of them');
  ok('a level-up\'s diamonds are saved with its pay, once');
}
{ // the quick-match rank (#316) moves in the stash write of the match's pay: a failed save moves nothing
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), { rankAfter } = await import('./rank.ts'), a = await import('../progress.ts?rank');
  const win = s => rankAfter(s, { rating: 3, rival: false, top: 7, before: { turn: 0 }, after: { winner: 0 } }), paid = (xp = 10) => a.award({ xp, coins: 0 }, undefined, undefined, undefined, win).saved; // a counted win with the pay
  const at = () => { const m = a.stash(), d = readStash(disk.get('stash.json') ?? null); return [[m.rank, m.rankNet], [d.rank, d.rankNet], a.profile().xp, readProfile(disk.get('profile.json') ?? null).xp]; }; // in memory and on disk
  eq([paid(), at()], [true, [[1, 1], [1, 1], 10, 10]], 'a counted win: its count is saved with the pay, with no level-up');
  globalThis.__fail = 'stash.new.json';
  eq([paid(), at()], [false, [[1, 1], [1, 1], 10, 10]], 'the stash not saved: the profile goes back, the rank and its net stay');
  globalThis.__fail = 'profile.new.json';
  eq([paid(), at()], [false, [[1, 1], [1, 1], 10, 10]], 'the profile not saved: the stash is not written either');
  globalThis.__fail = undefined;
  eq([paid(0), at()], [true, [[1, 2], [1, 2], 10, 10]], 'a match that paid nothing still saves its count');
  eq([paid(), at()], [true, [[2, 0], [2, 0], 20, 20]], 'the third: the rank is up, saved');
  eq([a.dayCase('2026-12-07', false).length, at()[1], readStash(disk.get('stash.json')).matchDay], [1, [2, 0], '2026-12-07'], 'the day\'s case, a later stash write, keeps the rank');
  ok('the rank is saved with the match\'s pay, or not at all');
}
{ // the move from tuning into cue levels: at launch, once, across any one failed write or a crash between the two files
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?move${++fresh}`); a.profile(); return a; }; // a launch reads the save
  const onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  const mastery = { house: { xp: 6000, paid: 4, power: 1, spin: 1, aim: 2 }, whisper: { xp: 1200, paid: 1, power: 0, spin: 1, aim: 0 } };
  const old = (more = {}) => { disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, coins: 1000, owned: ['house', 'whisper'], mastery, ...more })); };
  const moved = [{ house: 6, whisper: 2 }, { house: 20, whisper: 10 }], rec = { house: 4, whisper: 1 }; // the paid steps moved
  old(); await app();
  let [p, s] = onDisk();
  eq([p.coins, p.moved, p.mastery, s.levels, s.pieces, s.moved, s.movedXp], [1150, rec, mastery, ...moved, rec, { house: 6000, whisper: 1200 }], 'a launch moves the tuning: the coins back and the receipt in the profile, the levels, pieces and record in the stash; the mastery stays for older apps');
  await app(); eq(onDisk(), [p, s], 'the next launch moves nothing');
  old(); globalThis.__fail = 'profile.new.json';
  let a = await app();
  eq([disk.get('profile.json'), disk.get('stash.json'), a.profile().coins, a.stash().moved], [JSON.stringify({ ...NEW, coins: 1000, owned: ['house', 'whisper'], mastery }), undefined, 1000, {}], 'the profile not saved: nothing moved, on disk or in memory');
  globalThis.__fail = undefined; await app();
  eq([onDisk()[0].coins, onDisk()[1].levels], [1150, moved[0]], 'and the next launch moves it');
  old(); globalThis.__fail = 'stash.new.json';
  a = await app();
  eq([onDisk()[0].coins, onDisk()[0].moved, onDisk()[1].moved, a.profile().coins], [1150, rec, {}, 1150], 'the stash not saved: the profile keeps its coins and receipt');
  globalThis.__fail = undefined; await app();
  eq([onDisk()[0].coins, onDisk()[1].levels, onDisk()[1].pieces, onDisk()[1].moved], [1150, ...moved, rec], 'the next launch writes the stash only: the coins never come twice');
  old({ coins: 1150, moved: rec }); disk.set('stash.json', JSON.stringify({ diamonds: 5, paid: 2 })); // a crash between the two writes
  await app();
  eq([onDisk()[0].coins, onDisk()[1].levels, onDisk()[1].diamonds], [1150, moved[0], 5], 'a crash after the profile: the stash is written at the next launch, without the coins');
  old(); disk.set('stash.json', JSON.stringify({ moved: rec, movedXp: { house: 6000, whisper: 1200 }, levels: { house: 7, whisper: 2 } })); // a stash moved on another device, pulled
  await app();
  eq([onDisk()[0].coins, onDisk()[1].levels], [1000, { house: 7, whisper: 2 }], 'a stash with the record (pulled from a device that moved it), the profile without its receipt (an older app saved it): nothing moves again, no coins twice');
  old(); disk.set('stash.json', '{oops');
  await app(); eq([onDisk()[0].coins, disk.get('stash.json')], [1000, '{oops'], 'a damaged stash: nothing moves until Start again');
  const b = await app(); b.resetProfile();
  eq([onDisk()[0].coins, onDisk()[1].levels], [1150, moved[0]], 'Start again: a new stash, and the tuning moves into it');
  old(); const kept = disk.get('profile.json'); disk.set('stash.json', JSON.stringify({ diamonds: 1 })); disk.set('profile.json', kept.slice(0, -1));
  await app(); eq([disk.get('profile.json'), readStash(disk.get('stash.json')).moved], [kept.slice(0, -1), {}], 'a damaged profile: nothing moves');
  disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, mastery: { house: { xp: 6000, paid: 4, power: 2, spin: 0, aim: 2 } } })); // 5/3/7 moves to 4/4/7
  const c = await app();
  eq([c.stash().notice, readStash(disk.get('stash.json')).notice], [true, true], 'a stat came out lower: the stash holds the notice for the Cues screen');
  eq([c.noticeSeen(), readStash(disk.get('stash.json')).notice, c.stash().notice], [true, false, false], 'said once: saved as said');
  ok('the move from tuning: once, at launch, never over a damaged file');
}
{ // the move per cue, again whenever the profile's mastery holds more than the stash's record (an older app played on)
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?again${++fresh}`); a.profile(); return a; };
  const onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  const house = (paid, xp = 1000, aim = 0) => ({ xp, paid, power: Math.min(paid, 1), spin: 0, aim: Math.max(0, paid - 1) + aim });
  // the review's case C: phone B (this app) moves a House Cue with 1 paid step; tablet A (an older app) buys step 2 for
  // 600 coins, and its profile, which never had B's 150 back, wins the sync
  disk.set('profile.json', JSON.stringify({ ...NEW, coins: 1000, mastery: { house: house(1) } }));
  await app();
  eq([onDisk()[0].coins, onDisk()[1].levels], [1150, { house: 2 }], 'B: level 2, 150 back');
  disk.set('profile.json', JSON.stringify({ ...NEW, coins: 400, mastery: { house: house(2) } })); // A's profile, pulled
  await app();
  eq([onDisk()[0].coins, onDisk()[1].levels], [500, { house: 3 }], 'the step bought on A moves: level 3, and the 100 more it gives back (250 in all for 2 steps)');
  await app(); eq(onDisk()[0].coins, 500, 'the same profile again: nothing moves twice');
  disk.set('profile.json', JSON.stringify({ ...onDisk()[0], moved: undefined, mastery: { house: house(4, 6000, 0) } })); // A again: steps 3 and 4 and cue XP, the receipt dropped
  await app();
  const [p, s] = onDisk();
  eq([p.coins, s.levels.house], [500, 6], 'steps 3 and 4: level 6, no coins back (they cost less than the level), and none twice');
  const bank = s.pieces.house;
  disk.set('profile.json', JSON.stringify({ ...p, mastery: { house: house(4, 20000, 0) } })); // cue XP earned on A after the move
  await app();
  eq(onDisk()[1].pieces.house - bank, Math.floor(20000 / 300) - Math.floor(6000 / 300), 'the cue XP earned after the move: its pieces, once');
  await app(); eq(onDisk()[1].pieces.house - bank, 66 - 20, 'and not again');
  ok('the move per cue: what an older app added after it moves too, once');
}
{ // the Maxxed comes back at launch when the cue levels count Tuningmaxxing and the profile lacks it (no save loses a cue)
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?maxxed${++fresh}`); a.profile(); return a; };
  const t = (xp, paid, power = 0, spin = 0, aim = 0) => ({ xp, power, spin, aim, paid });
  const three = { house: t(6000, 4, 1, 1, 2), ironwood: t(6000, 4, 2, 0, 2), whisper: t(6000, 4, 1, 1, 2) }; // 3 cues with all 4 steps paid
  disk.set('profile.json', JSON.stringify({ ...NEW, owned: ['house', 'ironwood', 'whisper'], mastery: three }));
  eq((await app()).profile().owned.includes('maxxed'), true, 'the tuning that earned it moves to 3 cues at level 6: the Maxxed');
  disk.set('profile.json', JSON.stringify({ ...NEW, owned: ['house', 'ironwood', 'whisper', 'maxxed'], mastery: three })); disk.delete('stash.json');
  eq((await app()).profile().owned.includes('maxxed'), true, 'owned before the move: owned after');
  disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, owned: ['house', 'ironwood', 'whisper'] }));
  disk.set('stash.json', JSON.stringify({ levels: { house: 6, ironwood: 7, whisper: 6 } })); // a crash between a level-up's two writes, or an older app's profile won a sync
  const a = await app();
  eq([a.profile().owned.includes('maxxed'), readProfile(disk.get('profile.json')).owned.includes('maxxed')], [true, true], 'a save that lost the Maxxed gets it back, saved');
  disk.set('stash.json', JSON.stringify({ levels: { house: 6, ironwood: 7 } })); disk.set('profile.json', JSON.stringify({ ...NEW }));
  eq((await app()).profile().owned.includes('maxxed'), false, 'two cues at level 6: not yet');
  ok('the Maxxed: given back at launch whenever the cue levels count it');
}
{ // a linked device with no stash file (an update from before the stash): its stash waits for the server's (account.ts settle)
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?wait${++fresh}`); a.profile(); return a; };
  const { settled } = await import('./stash.ts');
  const linked = () => disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true }));
  const tuned = { ...NEW, xp: 1950, coins: 2000, owned: ['house', 'ironwood'], mastery: { house: { xp: 6000, paid: 4, power: 1, spin: 1, aim: 2 } } };
  disk.set('profile.json', JSON.stringify(tuned)); linked();
  const a = await app();
  eq([a.stash().wait, disk.has('stash.json'), readProfile(disk.get('profile.json')).coins], [true, false, 2000], 'waiting: the tuning does not move, nothing written');
  disk.set('stash.json', JSON.stringify({ ...readStash(null), pieces: { ironwood: 20, banker: 15 }, wait: true })); // pieces from play while waiting
  const b = await app();
  eq([b.levelUpCue('ironwood'), b.profile().coins, readProfile(disk.get('profile.json')).coins, b.stash().levels], [false, 2000, 2000, {}], 'a level-up waits too: no coins taken');
  eq([b.unlockByPieces('banker'), b.profile().owned, b.stash().pieces.banker], [false, ['house', 'ironwood'], 15], 'and an unlock by pieces: the server may hold these pieces spent');
  const g = b.award({ xp: 650, coins: 10 }, 'house');
  eq([g.saved, readStash(disk.get('stash.json')).wait, readStash(disk.get('stash.json')).pieces.house, readProfile(disk.get('profile.json')).xp], [true, true, 2, 2600], 'play saves while waiting, its pieces with it (offline)');
  disk.set('stash.json', JSON.stringify(settled(null, readStash(disk.get('stash.json'))))); // the pull met a server with no stash
  const before = readProfile(disk.get('profile.json')).coins, c = await app();
  eq([c.stash().wait, c.stash().moved, c.stash().levels.house, c.profile().coins], [false, { house: 4 }, 6, before], 'the wait over: the tuning moves at the next launch (4 paid steps: no coins back)');
  disk.clear(); disk.set('profile.json', JSON.stringify(tuned));
  eq((await app()).stash().moved, { house: 4 }, 'not linked: no wait, the tuning moves at once');
  disk.set('profile.json', JSON.stringify(tuned)); disk.set('stash.json', JSON.stringify({ ...readStash(null), wait: true })); linked();
  disk.set('account.json', JSON.stringify({ ...JSON.parse(disk.get('account.json')), sync: false })); // signed out, merged or deleted: no pull will come
  eq([(await app()).stash().wait, readStash(disk.get('stash.json')).moved], [false, { house: 4 }], 'sync off: the wait ends at launch and the tuning moves');
  disk.set('profile.json', JSON.stringify(tuned)); disk.set('stash.json', '{oops'); disk.set('stash.bak.json', '{oops'); linked(); // a damaged stash on a linked device
  const h = await app();
  eq([h.damagedSaves().stash, h.resetProfile(), readStash(disk.get('stash.json')).wait, readStash(disk.get('stash.json')).moved], [true, true, true, {}], 'Start again writes a waiting stash: the server\'s meets it (account.ts settle), none of its levels is pushed over');
  const server = { ...readStash(null), levels: { house: 6 }, pieces: { house: 5 }, moved: { house: 4 }, movedXp: { house: 6000 } }; // another device moved it
  disk.set('profile.json', JSON.stringify(tuned)); disk.set('stash.json', JSON.stringify(settled(server, { ...readStash(null), pieces: { house: 2 }, wait: true }))); linked();
  const d = await app();
  eq([d.stash().pieces.house, d.stash().levels.house, d.profile().coins], [7, 6, 2000], 'met with a stash that moved it already: its bank is not added again, no coins');
  ok('a linked device born with no stash waits for the server\'s: no move, no level-up, play still saves');
}
{ // a waiting stash plays and shows its cues as the move would make them (levels.ts asMoved), and writes nothing
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?virt${++fresh}`); a.profile(); return a; };
  const { settled } = await import('./stash.ts');
  const tuned = { ...NEW, coins: 2000, owned: ['house', 'ironwood'], mastery: { house: { xp: 6000, paid: 4, power: 1, spin: 1, aim: 2 }, ironwood: { xp: 6000, paid: 2, power: 1, spin: 1, aim: 0 } } };
  disk.set('profile.json', JSON.stringify(tuned)); disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true }));
  const a = await app(), shown = [a.cueStash().levels, a.ownStats('house'), a.ownStats('ironwood'), a.ownBonus('house')];
  eq([a.stash().wait, a.cueStash().wait, shown[0], shown[1]], [true, true, { house: 6, ironwood: 3 }, { power: 4, spin: 4, aim: 7 }], 'waiting: House at level 6 and 4/4/7, not level 1');
  eq([disk.has('stash.json'), readProfile(disk.get('profile.json')).coins], [false, 2000], 'nothing written, no coins');
  disk.set('stash.json', JSON.stringify(settled(null, a.stash()))); // the pull met a server with no stash
  const b = await app();
  eq([b.stash().wait, b.stash().levels, b.ownStats('house'), b.ownStats('ironwood'), b.ownBonus('house'), b.profile().coins], [false, ...shown, 2250], 'the wait over: the real move, the same levels and stats, 250 coins back');
  eq((await app()).profile().coins, 2250, 'once');
  ok('a waiting stash shows and plays its cues as the move would make them');
}
{ // a cue level-up and an unlock by pieces change both files: saved together, or neither, across any one failed write
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts');
  let fresh = 0; const app = () => import(`../progress.ts?levels${++fresh}`), onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  const start = (p, s) => { disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, ...p })); disk.set('stash.json', JSON.stringify(s)); return onDisk(); };
  const up = () => [start({ coins: 1000, owned: ['house', 'ironwood'] }, { pieces: { ironwood: 6 } }), app()];
  { const [, a] = up(), b = await a;
    eq([b.levelUpCue('ironwood'), onDisk()[0].coins, onDisk()[1].levels, onDisk()[1].pieces, b.ownStats('ironwood').power], [true, 850, { ironwood: 2 }, {}, 9], 'saved: 150 coins and 6 pieces for level 2, played at once (Power 9)');
    eq([b.levelUpCue('ironwood'), onDisk()[0].coins], [false, 850], 'nothing to spend: nothing saved'); }
  for (const f of ['stash.new.json', 'profile.new.json']) { // the stash is written first (the level), then the profile (the coins)
    const [was, a] = up(), b = await a; globalThis.__fail = f;
    eq([b.levelUpCue('ironwood'), onDisk(), [b.profile(), b.stash()]], [false, was, was], `${f} fails: neither file changed, on disk or in memory`);
    globalThis.__fail = undefined;
  }
  { const [was, a] = up(), b = await a; let n = 0; globalThis.__fail = f => f === 'profile.new.json' || (f === 'stash.new.json' && ++n > 1); // the profile fails, then putting the stash back fails
    const r = b.levelUpCue('ironwood'), [p, s] = onDisk();
    eq([r, p.coins, s.levels.ironwood, b.stash().levels.ironwood, b.profile().coins], [false, was[0].coins, 2, 2, 1000], 'two writes fail: the level is kept without its coins (never the coins without the level); memory as on disk');
    globalThis.__fail = undefined; }
  const un = () => [start({ coins: 5 }, { pieces: { banker: 15 } }), app()];
  { const [, a] = un(), b = await a;
    eq([b.unlockByPieces('banker'), onDisk()[0].owned, onDisk()[1].pieces, onDisk()[0].coins], [true, ['house', 'banker'], {}, 5], 'an unlock by pieces: the cue, for 15 Banker pieces'); }
  for (const f of ['profile.new.json', 'stash.new.json']) { // the profile first (the cue), then the stash (the pieces)
    const [was, a] = un(), b = await a; globalThis.__fail = f;
    eq([b.unlockByPieces('banker'), onDisk(), [b.profile(), b.stash()]], [false, was, was], `${f} fails: neither file changed`);
    globalThis.__fail = undefined;
  }
  { const [was, a] = un(), b = await a; let n = 0; globalThis.__fail = f => f === 'stash.new.json' || (f === 'profile.new.json' && ++n > 1);
    eq([b.unlockByPieces('banker'), onDisk()[0].owned, onDisk()[1].pieces, b.profile().owned], [false, ['house', 'banker'], was[1].pieces, ['house', 'banker']], 'two writes fail: the cue is kept with its pieces (never the pieces spent for nothing)');
    globalThis.__fail = undefined; }
  start({}, { pieces: { banker: 15 } }); disk.set('profile.json', '{oops');
  const d = await app();
  eq([d.unlockByPieces('banker'), disk.get('profile.json'), readStash(disk.get('stash.json')).pieces], [false, '{oops', { banker: 15 }], 'a damaged profile: nothing saved over it, nor the pieces spent');
  ok('a cue level-up and an unlock by pieces save both files or neither');
}
{ // pieces in with a pay: the play pieces of the cue in hand and a route passed with its cue owned, saved with the pay
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts');
  let fresh = 0; const app = () => import(`../progress.ts?pieces${++fresh}`), onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  disk.set('profile.json', JSON.stringify({ ...NEW, xp: 1950, owned: ['house', 'ratchet'] })); // level 7: the Ratchet, owned by its pieces, comes at 8
  const a = await app(), g = a.award({ xp: 650, coins: 0 }, 'house');
  eq([g.saved, onDisk()[1].pieces, onDisk()[1].meter, g.drops.filter(d => d.kind === 'piece')], [true, { ratchet: 10, house: 2 }, { house: 50 }, [{ kind: 'piece', id: 'ratchet', n: 10, rarity: CUES.ratchet.rarity }, { kind: 'piece', id: 'house', n: 2, rarity: 0 }]], 'level 8 with the Ratchet owned: its 10 pieces; 650 XP: 2 House Cue pieces');
  globalThis.__fail = 'stash.new.json';
  const lost = a.award({ xp: 300, coins: 0 }, 'house');
  eq([lost.saved, lost.drops, onDisk()[0].xp, onDisk()[1].pieces.house], [false, [], 2600, 2], 'the stash not saved: the pay goes back, and the card shows no piece');
  globalThis.__fail = undefined;
  // a feat passed with its cue owned: matchEnd's feats pay its pieces too
  disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, owned: ['house', 'banker'], feats: { bank: { play: 29, scen: 0 } } }));
  const b = await app();
  const fd = b.featsDone({ bank: 1 }); eq([fd.saved, onDisk()[1].pieces, fd.drops.filter(d => d.kind === 'piece')], [true, { banker: 15 }, [{ kind: 'piece', id: 'banker', n: 15, rarity: CUES.banker.rarity }]], 'the 30th bank shot: 15 Banker pieces, a drop for the card');
  eq([b.award({ xp: 25, coins: 25 }, undefined, undefined, ['surveyor']).saved, onDisk()[1].pieces.surveyor], [true, undefined], 'also on a cue not owned: no pieces (its unlock gives the cue instead)');
  // the 10th lesson with the Surveyor owned (the web starter gives it): its pieces, once
  disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, owned: ['house', 'surveyor'] }));
  const c = await app();
  eq([c.unlockCue('surveyor'), onDisk()[1].pieces], [true, {}], 'at launch: an owned cue, nothing');
  globalThis.__fail = 'stash.new.json';
  eq([c.award({ xp: 25, coins: 25 }, undefined, undefined, ['surveyor']).saved, onDisk()[1].pieces, onDisk()[0].xp], [false, {}, 0], 'the 10th lesson\'s pay not saved: nor its pieces, so the lesson is not passed and passing it again pays both');
  globalThis.__fail = undefined;
  eq([c.award({ xp: 25, coins: 25 }, undefined, undefined, ['surveyor']).saved, onDisk()[1].pieces], [true, { surveyor: 10 }], 'saved: 10 Surveyor pieces with the 10th lesson\'s pay');
  ok('a pay brings play pieces and the pieces of a route passed with its cue owned');
}
{ // a cue a saved pay unlocks is a cue drop (a tile), not words: a level's (award, careerDone) and a scenario feat's (award's then); none when not saved
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  let fresh = 0; const app = () => import(`../progress.ts?cues${++fresh}`), cue = id => ({ kind: 'cue', id, n: 1, rarity: CUES[id].rarity });
  disk.set('profile.json', JSON.stringify({ ...NEW, xp: 1950, feats: { bank: { play: 29, scen: 0 } } })); // level 7, one bank shot from the Banker
  const a = await app(); globalThis.__fail = 'profile.new.json';
  eq(a.award({ xp: 650, coins: 0 }).drops, [], 'not saved: no cue drop');
  globalThis.__fail = undefined;
  const g = a.award({ xp: 650, coins: 0 }, undefined, p => feat(p, 'bank', 1, true));
  eq([g.saved, g.drops.filter(d => d.kind === 'cue')], [true, [cue('ratchet'), cue('banker')]], 'level 8 and a scenario\'s 30th bank shot: the Ratchet and the Banker, a drop each');
  eq(a.award({ xp: 10, coins: 0 }).drops.filter(d => d.kind === 'cue'), [], 'owned: never again');
  disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, xp: 1950 }));
  eq((await app()).careerDone('garage-1', 1, { xp: 650, coins: 0 }).drops[0], cue('ratchet'), 'a Career try that reaches level 8: the Ratchet first');
  ok('a cue a pay unlocks is a cue drop');
}
{ // give(drops): the stash first, then the profile (src/saves.ts payOnce); a failed second save puts the first back; a damaged file is never written
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts');
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?give${++fresh}`); a.profile(); return a; };
  const onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  const start = (p, s) => { disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, ...p })); disk.set('stash.json', JSON.stringify(s)); return onDisk(); };
  const drops = [{ kind: 'coins', n: 50 }, { kind: 'diamonds', n: 3 }, { kind: 'case', case: 'hard', n: 1 }];
  { start({ coins: 5 }, { diamonds: 1 }); const a = await app();
    eq([a.give(drops), onDisk()[0].coins, onDisk()[1].diamonds, onDisk()[1].cases.held.hard, a.profile().coins], [drops, 55, 4, [1], 55], 'saved (the drops as paid): coins in the profile, diamonds and the case in the stash');
    eq(typeof onDisk()[1].cases.seed, 'number', 'the first give draws the case seed and saves it');
    const seed = onDisk()[1].cases.seed; a.give(drops); eq(onDisk()[1].cases.seed, seed, 'and never changes it'); }
  { const { LEVELS } = await import('./economy.ts'), c = LEVELS.maxedPieceCoins[CUES.house.rarity]; start({ coins: 5 }, { levels: { house: 10 } }); const a = await app();
    eq([a.give([{ kind: 'piece', id: 'house', n: 2, rarity: CUES.house.rarity }]), onDisk()[0].coins], [[{ kind: 'coins', n: 2 * c }], 5 + 2 * c], 'pieces for a cue at level 10: paid and given back as coins (#403)'); }
  for (const f of ['stash.new.json', 'profile.new.json']) {
    const was = start({ coins: 5 }, { diamonds: 1, cases: { seed: 9 } }), a = await app(); globalThis.__fail = f;
    eq([a.give(drops), onDisk(), [a.profile(), a.stash()]], [null, was, was], `${f} fails: neither file changed, on disk or in memory (the stash put back)`);
    globalThis.__fail = undefined;
  }
  { start({ coins: 5 }, { diamonds: 1, cases: { seed: 9 } }); const a = await app(); let n = 0; globalThis.__fail = f => f === 'profile.new.json' || (f === 'stash.new.json' && ++n > 1); // the profile fails, then putting the stash back fails
    eq([a.give(drops), onDisk()[0].coins, onDisk()[1].diamonds], [null, 5, 4], 'two writes fail: the stash was written first, so it keeps the drops it holds, never the profile\'s without them');
    globalThis.__fail = undefined; }
  start({ coins: 5 }, { diamonds: 1 }); disk.set('profile.json', '{oops');
  { const a = await app(); eq([a.give(drops), disk.get('profile.json'), readStash(disk.get('stash.json')).diamonds], [null, '{oops', 1], 'a damaged profile: nothing written'); }
  start({ coins: 5 }, { diamonds: 1 }); disk.set('stash.json', '{oops'); disk.set('stash.bak.json', '{oops');
  { const a = await app(); eq([a.give(drops), disk.get('stash.json'), readProfile(disk.get('profile.json')).coins], [null, '{oops', 5], 'a damaged stash: nothing written'); }
  ok('give: the stash, then the profile, or neither');
}
{ // opening a case: one stash save writes opened + 1 and the stash's drops, so a relaunch before it shows the same case and after it never rolls it twice
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), { open, playerBand } = await import('./cases.ts'), { CASES } = await import('./economy.ts');
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?open${++fresh}`); a.profile(); return a; };
  const onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  disk.set('profile.json', JSON.stringify(NEW)); disk.set('stash.json', JSON.stringify({ cases: { seed: 5, held: { soft: [3, 1] } } }));
  const [p0, s0] = onDisk(), first = open(p0, s0, 'soft').drops;
  globalThis.__fail = 'stash.new.json';
  eq([(await app()).openCase('soft'), onDisk()[1].cases.opened.soft], [null, 0], 'the stash not saved: nothing opened, nothing shown');
  globalThis.__fail = undefined;
  const a = await app(), got = a.openCase('soft');
  eq(got.drops, first, 'a relaunch: the same case, at the band it was earned in');
  eq([onDisk()[1].cases.opened.soft, onDisk()[1].cases.held.soft], [1, [1]], 'saved: opened + 1, the case no longer held');
  const b = await app(), again = b.openCase('soft');
  eq([again.drops === first, onDisk()[1].cases.opened.soft, b.openCase('soft')], [false, 2, null], 'after the save: the next case rolls, never the first again; none left');
  let n = 0; disk.set('stash.json', JSON.stringify({ ...onDisk()[1], cases: { ...onDisk()[1].cases, held: { soft: [1] } } })); globalThis.__fail = f => f === 'profile.new.json' && ++n === 1;
  const c = await app(), before = onDisk();
  eq([c.openCase('soft'), onDisk()], [null, before], 'the profile not saved: the stash is put back, the case still held');
  globalThis.__fail = undefined;
  // buying: the price and the open in the same two saves, at the player's band
  const coins = CASES.soft.price.coins, diamonds = CASES.tour.price.diamonds; // just enough for one of each
  disk.set('profile.json', JSON.stringify({ ...NEW, xp: 30000, coins })); disk.set('stash.json', JSON.stringify({ diamonds, cases: { seed: 5 } })); // a player past band 1
  const d = await app(), [p1, s1] = onDisk(), soft = d.buyCase('soft', '2026-12-07');
  eq(playerBand(p1) > 1 && soft.drops[0].n !== open(p1, s1, 'soft', 1).drops[0].n, true, 'not at band 1');
  eq([soft.drops, onDisk()[1].softBought, onDisk()[1].cases.opened.soft], [open(p1, s1, 'soft', playerBand(p1)).drops, 1, 1], 'a Soft Case: opened at once at the player\'s band, counted');
  eq(onDisk()[0].coins, coins - CASES.soft.price.coins + soft.drops.filter(x => x.kind === 'coins').reduce((t, x) => t + x.n, 0), 'its price paid, its coins in');
  eq([d.buyCase('tour', '2026-12-07') !== null, onDisk()[1].cases.opened.tour], [true, 1], 'a Tour Case for diamonds');
  disk.set('stash.json', JSON.stringify({ cases: { seed: 5 } }));
  eq([(await app()).buyCase('hard', '2026-12-07'), onDisk()[1].cases.opened.hard], [null, 0], 'too few diamonds: refused, nothing written');
  { // pieces past what their cue can take: the reveal shows the coins they paid (#403)
    const { LEVELS, CUE_LEVELS } = await import('./economy.ts'), { unlockPieces } = await import('./levels.ts');
    const pieces = Object.fromEntries(CUE_IDS.map(id => [id, (NEW.owned.includes(id) ? 0 : unlockPieces(id)) + LEVELS.piecesToLevel[CUE_LEVELS[id].rarity].reduce((a, b) => a + b, 0) - 1])); // room for one each
    let seed = 0; const stashOf = () => JSON.stringify({ pieces, cases: { seed, held: { soft: [1] } } });
    const hit = () => open(NEW, readStash(stashOf()), 'soft').drops.some(x => x.kind === 'piece' && x.n > 1);
    do ++seed; while (seed < 1000 && !hit());
    eq(hit(), true, 'a seed whose case gives a cue more pieces than it can take');
    disk.set('profile.json', JSON.stringify(NEW)); disk.set('stash.json', stashOf());
    const got = (await app()).openCase('soft').drops, coins = got.filter(x => x.kind === 'coins').reduce((t, x) => t + x.n, 0);
    eq([got.every(x => x.kind !== 'piece' || x.n === 1), onDisk()[0].coins - NEW.coins], [true, coins], 'one piece kept, the rest shown as coins: the reveal\'s coins are the wallet\'s');
    disk.set('profile.json', JSON.stringify({ ...NEW, coins: CASES.soft.price.coins })); disk.set('stash.json', JSON.stringify({ pieces, cases: { seed } }));
    const bought = (await app()).buyCase('soft', '2026-12-07').drops, tiles = bought.filter(x => x.kind === 'coins');
    eq([bought.every(x => x.kind !== 'piece' || x.n === 1), tiles.length, onDisk()[0].coins], [true, 1, tiles[0].n], 'bought: the drops as paid too, its coins one tile'); }
  ok('a case opens once: the same contents until its save, never again after');
}
{ // a case's pieces that complete a cue unlock it (slice 2's piece unlock) before the reveal plays, and the reveal shows the cue as new (#313)
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), { open } = await import('./cases.ts'), { unlockPieces } = await import('./levels.ts');
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?cue${++fresh}`); a.profile(); return a; };
  const onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  // a seed whose first Soft Case holds pieces of a cue not owned, of a rarity past Common
  let seed = 0, id;
  do id = open(NEW, readStash(JSON.stringify({ cases: { seed: ++seed, held: { soft: [1] } } })), 'soft').drops.find(d => d.kind === 'piece' && d.rarity > 0 && !NEW.owned.includes(d.id))?.id; while (!id);
  const need = unlockPieces(id), start = (pieces, more = {}) => { disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, ...more.p })); disk.set('stash.json', JSON.stringify({ cases: { seed, held: { soft: [1] } }, pieces, ...more.s })); };
  const of = drops => drops.filter(d => d.kind === 'piece' && d.id === id).reduce((n, d) => n + d.n, 0), own = () => onDisk()[1].pieces[id] ?? 0;
  start({ [id]: need - 1 });
  const a = await app(), got = a.openCase('soft').drops, n = of(got), shown = a.newCues(got);
  eq(n > 0 && n < need, true, 'the case alone does not unlock the cue');
  eq(shown, [...got.filter(d => d.kind !== 'piece' || d.id !== id), { kind: 'cue', id, n: 1, rarity: CUES[id].rarity }], 'the pieces complete the cue: its piece drops become the one cue drop, the others stay');
  eq([onDisk()[0].owned.includes(id), own(), onDisk()[1].cases.opened.soft], [true, n - 1, 1], 'saved before the reveal plays: the cue owned, its unlock count of pieces spent, the rest kept');
  const b = await app(); // the app closed in the reveal
  eq([b.profile().owned.includes(id), b.openCase('soft'), onDisk()[1].cases.opened.soft, own()], [true, null, 1, n - 1], 'a relaunch: the cue and the drops are there, and the case is not rolled again');
  start({ [id]: need - n });
  const e = await app(), exact = e.openCase('soft').drops;
  eq([of(exact), e.newCues(exact).some(x => x.kind === 'cue' && x.id === id), onDisk()[0].owned.includes(id), own()], [n, true, true, 0], 'exactly the unlock count: unlocked, no piece left');
  // one cue in two drops (a case's piece drop and its bonus): unlocked once, shown once
  start({ [id]: need - 2 });
  const g = await app(), bit = { kind: 'piece', id, n: 1, rarity: CUES[id].rarity }, two = [bit, { kind: 'coins', n: 5 }, bit];
  eq([g.give(two), g.newCues(two), own()], [two, [{ kind: 'coins', n: 5 }, { kind: 'cue', id, n: 1, rarity: CUES[id].rarity }], 0], 'two drops of one cue: one cue drop');
  // wild pieces are the player's to spend: a cue that only they would complete stays for the Cues screen
  start({ [id]: need - n - 1 }, { s: { wild: [50, 50, 50, 50] } });
  const c = await app(), kept = c.openCase('soft').drops, wild = onDisk()[1].wild; // with what the case itself gave
  eq([c.newCues(kept), onDisk()[0].owned.includes(id), onDisk()[1].wild, own()], [kept, false, wild, need - 1], 'one own piece short with wild pieces to spare: not unlocked, no wild piece spent');
  // the unlock not saved: the reveal shows the pieces, which stay, and the Cues screen unlocks the cue later
  start({ [id]: need - 1 });
  const d = await app(), lost = d.openCase('soft').drops; globalThis.__fail = 'profile.new.json';
  eq([d.newCues(lost), onDisk()[0].owned.includes(id), own()], [lost, false, need - 1 + n], 'the unlock not saved: no cue shown, the cue not owned, its pieces kept');
  globalThis.__fail = undefined;
  eq([d.unlockByPieces(id), onDisk()[0].owned.includes(id)], [true, true], 'and the Cues screen unlocks it');
  ok('a cue the pieces of a case complete is unlocked for the reveal');
  // a stash that waits for the cloud save: the Shop's key is off (shop.ts offer), and a press that got through writes nothing
  start({}, { p: { coins: 99999 }, s: { wait: true, diamonds: 999 } }); disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true })); // linked, so the wait holds at launch
  const w = await app(), files = () => [disk.get('profile.json'), disk.get('stash.json')], before = files();
  eq([w.stash().wait, w.openCase('soft'), w.buyCase('soft', '2026-12-07'), w.buyCase('tour', '2026-12-07'), files()], [true, null, null, null, before], 'a waiting stash: no case opened or bought, nothing written');
  ok('a waiting stash opens and buys no case');
}
{ // the day's case: the first finished match of the day against the AI holds a Soft Case, on its own day mark
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), { DAY_CASE } = await import('./economy.ts');
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?day${++fresh}`); a.profile(); return a; };
  const held = () => readStash(disk.get('stash.json') ?? null).cases.held.soft.length, got = Object.entries(DAY_CASE).map(([id, n]) => ({ kind: 'case', case: id, n })); // got = the case's drops, for the card
  disk.set('profile.json', JSON.stringify(NEW));
  const a = await app();
  eq([a.dayCase('2026-12-07'), held(), readStash(disk.get('stash.json')).matchDay], [got, DAY_CASE.soft, '2026-12-07'], 'the first match of the day: the day\'s case, held');
  eq([a.dayCase('2026-12-07'), held()], [[], DAY_CASE.soft], 'the second: none');
  eq([a.dayCase('2026-12-06'), held()], [[], DAY_CASE.soft], 'the clock set back: none');
  eq([a.dayCase('2026-12-08'), held(), readStash(disk.get('stash.json')).lastDay], [got, 2 * DAY_CASE.soft, ''], 'the next day: one more; the first win\'s mark is apart');
  disk.set('stash.json', JSON.stringify({ ...readStash(disk.get('stash.json')), lastDay: '2026-12-09' }));
  eq([(await app()).dayCase('2026-12-09'), held()], [got, 3 * DAY_CASE.soft], 'a first win paid today does not use up the day\'s case');
  eq([(await app()).dayCase('2026-12-10', true), held(), readStash(disk.get('stash.json')).matchDay], [[], 3 * DAY_CASE.soft, '2026-12-09'], 'a loss by an early 8 is no finished match: no case, the mark stays');
  globalThis.__fail = 'stash.new.json';
  eq([(await app()).dayCase('2026-12-10'), readStash(disk.get('stash.json')).matchDay], [[], '2026-12-09'], 'not saved: the mark stays, so the next match gives it');
  globalThis.__fail = undefined;
  disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true })); // linked, so the wait holds at launch
  disk.set('stash.json', JSON.stringify({ ...readStash(disk.get('stash.json')), wait: true })); const files = () => [disk.get('profile.json'), disk.get('stash.json')], before = files();
  eq([(await app()).dayCase('2026-12-10'), files()], [[], before], 'a waiting stash: no case and nothing written, so the mark stays for a later match');
  ok('the day\'s case: once a day, on its own mark');
}
{ // Fresh Chalk a case gave (SPEC open call 9): owed in the stash, moved to the daily save by its own payOnce, stash first; over the cap it pays coins
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), { CHALK } = await import('./economy.ts'), { CHALK_CAP } = await import('../daily/daily.ts');
  eq(CHALK.cap, CHALK_CAP, 'the cap of economy.json is the daily save\'s');
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?chalk${++fresh}`); a.profile(); return a; };
  const day = c => ({ firstDay: '2026-12-01', stars: {}, chalk: { charges: c, lastGrantDay: '2026-12-07', armed: false } });
  disk.set('profile.json', JSON.stringify({ ...NEW, coins: 5 })); disk.set('stash.json', JSON.stringify({ chalk: 3 }));
  let saved = null; const a = await app(), d = a.moveChalk(day(CHALK_CAP - 1), x => ((saved = x), true));
  eq([d.chalk.charges, saved, readStash(disk.get('stash.json')).chalk, readProfile(disk.get('profile.json')).coins], [CHALK_CAP, d, 0, 5 + 2 * CHALK.coins], 'one charge to the cap, the two over it as coins');
  eq(a.moveChalk(d, () => assert.fail('nothing owed: no save')), d, 'nothing owed: the same daily save');
  disk.set('stash.json', JSON.stringify({ chalk: 2 }));
  const b = await app(), was = day(1);
  eq([b.moveChalk(was, () => false), readStash(disk.get('stash.json')).chalk], [was, 2], 'the daily save fails: the chalk stays owed');
  globalThis.__fail = 'stash.new.json';
  eq([b.moveChalk(was, () => assert.fail('the stash first')), readStash(disk.get('stash.json')).chalk], [was, 2], 'the stash not saved: the daily save is not written');
  globalThis.__fail = undefined;
  disk.set('stash.json', JSON.stringify({ chalk: 3 })); globalThis.__fail = 'profile.new.json';
  const coins = readProfile(disk.get('profile.json')).coins, c = await app(), full = c.moveChalk(day(CHALK_CAP - 1), () => true);
  eq([full.chalk.charges, readStash(disk.get('stash.json')).chalk, readProfile(disk.get('profile.json')).coins], [CHALK_CAP, 2, coins], 'the profile not saved: the charge moves, the two over the cap stay owed');
  globalThis.__fail = undefined;
  eq([c.moveChalk(full, () => assert.fail('the daily save is full: not written again')), readStash(disk.get('stash.json')).chalk, readProfile(disk.get('profile.json')).coins], [full, 0, coins + 2 * CHALK.coins], 'the next move pays them as coins');
  ok('Fresh Chalk from a case: moved to the daily save once, over the cap as coins');
}
{ // a Career try (careerDone): the record, the drops and the pay ride one pay, the stash first; the first clear comes with the first pass, once
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), { CAREER } = await import('./economy.ts');
  let fresh = 0; const app = async () => { const a = await import(`../progress.ts?career${++fresh}`); a.profile(); return a; };
  const onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  const start = (p = {}, s = {}) => { disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, ...p })); disk.set('stash.json', JSON.stringify({ cases: { seed: 9 }, ...s })); return onDisk(); };
  const PAY = { xp: 40, coins: 20 }, clear = CAREER.chapters[0].stages[0].first, coins = clear.find(d => d.kind === 'coins').n, pieces = clear.find(d => d.kind === 'piece').n, star = CAREER.star;
  const live = { id: 'garage-1', score: [0, 0], table: { v: 1 } }, half = { xp: Math.round(PAY.xp * CAREER.replayPay), coins: Math.round(PAY.coins * CAREER.replayPay) }; // a replay's pay (career.replayPay)
  eq([clear.length, coins > 0, pieces > 0, half.xp > 0 && half.xp < PAY.xp, half.coins > 0 && half.coins < PAY.coins], [2, true, true, true, true], 'First Rack\'s first clear: coins and House Cue pieces; a replay pays a part of the pay');
  { start({}, { career: { live } }); const a = await app(), r = a.careerDone('garage-1', 3, PAY, 'house'), [p, s] = onDisk();
    eq([r.saved, r.stars, r.first, r.drops, r.paid], [true, 2, true, [{ kind: 'diamonds', n: 2 * star }, ...clear], PAY], 'a first pass with two stars: the card gets the stars, the first clear with their diamonds, and the pay; no level-up, so no diamonds of a level, and 40 XP is no play piece yet');
    eq([p.xp, p.coins, s.career, s.diamonds, s.pieces.house, s.meter.house], [40, 20 + coins, { stars: { 'garage-1': 3 }, fails: {}, out: [] }, 2 * star, pieces, 40], 'one pay: the try, the first clear, the stars\' diamonds and the cue\'s play meter; the match in play is gone');
    eq([a.profile(), a.stash()], [p, s], 'memory is what the disk holds');
    const again = a.careerDone('garage-1', 3, PAY, 'house');
    eq(again.paid, half, 'the card gets the pay as paid: the replay\'s share');
    eq([r.replay, again.replay], [false, true], 'and whether the try was a replay, for its pay row and Next');
    eq([again.saved, again.stars, again.first, again.drops, onDisk()[0].xp, onDisk()[0].coins, onDisk()[1].diamonds, onDisk()[1].pieces.house], [true, 0, false, [], 40 + half.xp, 20 + coins + half.coins, 2 * star, pieces], 'the same try again: the replay share of the pay (career.replayPay), no star and no first clear twice');
    const more = a.careerDone('garage-1', 7, PAY, 'house');
    eq([more.stars, onDisk()[1].diamonds, onDisk()[1].career.stars], [1, 3 * star, { 'garage-1': 7 }], 'the third star on a later try: its diamonds once');
    const up = a.careerDone('garage-3', 1, { xp: 160, coins: 0 });
    eq([up.to - up.from, up.drops[0], up.drops.at(-1)], [1, { kind: 'diamonds', n: star }, { kind: 'diamonds', n: onDisk()[1].diamonds - 4 * star }], 'a try that levels up: the level\'s diamonds are a drop of their own, after the star\'s');
    eq(onDisk()[1].diamonds - 4 * star > 0, true, 'a level-up pays its diamonds with the try');
    const lost = a.careerDone('garage-2', 0, PAY);
    eq([lost.saved, lost.stars, onDisk()[1].career.fails, onDisk()[0].xp, onDisk()[1].meter.house], [true, 0, { 'garage-2': 1 }, 40 + 2 * half.xp + 160 + 40, 40 + 2 * half.xp], 'a failed try: its whole pay, the fail counted, no play pieces without the player\'s own cue'); }
  for (const f of ['stash.new.json', 'profile.new.json']) { // a failed first save, a failed second save
    const was = start({ coins: 5 }, { diamonds: 1, career: { live } }), a = await app(); globalThis.__fail = f;
    const r = a.careerDone('garage-1', 7, PAY, 'house');
    eq([r.saved, r.drops, onDisk(), [a.profile(), a.stash()]], [false, [], was, was], `${f} fails: nothing kept on disk or in memory, the match in play still there, the card shows no pay`);
    globalThis.__fail = undefined;
    eq([a.careerDone('garage-1', 7, PAY, 'house').first, onDisk()[1].career, onDisk()[0].coins, onDisk()[1].diamonds], [true, { stars: { 'garage-1': 7 }, fails: {}, out: [] }, 25 + coins, 1 + 3 * star], 'the next try that saves is still the first clear, paid once');
  }
  { start(); const a = await app(); globalThis.__fail = 'stash.new.json'; const r = a.careerDone('garage-2', 0, { xp: 300, coins: 0 }, 'house'); // a pay with a level-up and a play piece in it
    eq([r.saved, r.drops], [false, []], 'not saved: the card shows no piece and no diamonds of a level');
    globalThis.__fail = undefined; const ok = a.careerDone('garage-2', 0, { xp: 300, coins: 0 }, 'house');
    eq([ok.saved, ok.drops.map(d => d.kind)], [true, ['diamonds', 'piece']], 'saved: it shows both'); }
  { start({ coins: 5 }, { diamonds: 1 }); const a = await app(); let n = 0; globalThis.__fail = f => f === 'profile.new.json' || (f === 'stash.new.json' && ++n > 1); // the profile fails, then putting the stash back fails
    eq([a.careerDone('garage-1', 7, PAY, 'house').saved, onDisk()[0].coins, onDisk()[1].career.stars, onDisk()[1].diamonds], [false, 5, { 'garage-1': 7 }, 1 + 3 * star], 'two writes fail: the stash was written first, so it keeps the record with its own goods, and the profile got nothing');
    globalThis.__fail = undefined;
    const b = await app(), r = b.careerDone('garage-1', 7, PAY, 'house');
    eq([r.saved, r.first, r.stars, onDisk()[0].coins, onDisk()[1].diamonds, onDisk()[1].pieces.house], [true, false, 0, 5 + half.coins, 1 + 3 * star, pieces], 'the next launch: the stage is cleared, so no first clear and no star is paid again'); }
  { // a crash between the two writes: the stash on disk has the try, the profile not
    start({ coins: 5 }, { diamonds: 1, career: { live } }); (await app()).careerDone('garage-1', 7, PAY, 'house'); const after = disk.get('stash.json');
    start({ coins: 5 }); disk.set('stash.json', after);
    const b = await app();
    eq([b.stash().career, b.stash().diamonds, b.profile().coins, b.profile().xp], [{ stars: { 'garage-1': 7 }, fails: {}, out: [] }, 1 + 3 * star, 5, 0], 'after the crash: the record and the diamonds are held and the match is not in play again; the coins and XP of that try are lost');
    const r = b.careerDone('garage-1', 7, PAY, 'house');
    eq([r.first, r.stars, r.drops, onDisk()[0].coins, onDisk()[1].diamonds, onDisk()[1].pieces.house], [false, 0, [], 5 + half.coins, 1 + 3 * star, pieces], 'the next try is a replay: nothing is paid twice'); }
  { const { LEVELS } = await import('./economy.ts');
    start({ xp: 1950, owned: ['house', 'ratchet'] }); const a = await app(), r = a.careerDone('garage-2', 0, { xp: 500, coins: 0 }); // level 7 to 8, where the Ratchet comes, owned already
    eq([r.saved, onDisk()[1].pieces.ratchet > 0, r.drops.some(d => d.kind === 'piece' && d.id === 'ratchet')], [true, true, true], 'a try that passes an owned cue\'s level pays that cue\'s pieces, as award does (levels.alreadyOwned)');
    start({ coins: 5 }, { levels: { house: 10 }, meter: { house: 290 } }); const b = await app(), full = b.careerDone('garage-2', 0, { xp: 40, coins: 0 }, 'house'); // a play piece for a cue at level 10
    eq([full.saved, onDisk()[0].coins, full.drops], [true, 5 + LEVELS.maxedPieceCoins[0], [{ kind: 'coins', n: LEVELS.maxedPieceCoins[0] }]], 'a piece its cue cannot take is paid in coins, saved with the try'); }
  { const was = start({ coins: 5 }, { career: { live } }); disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true })); disk.set('stash.json', JSON.stringify({ ...was[1], wait: true }));
    const a = await app(), files = [disk.get('profile.json'), disk.get('stash.json')];
    eq([a.careerDone('garage-1', 7, PAY, 'house').saved, [disk.get('profile.json'), disk.get('stash.json')]], [false, files], 'a waiting stash: no pay and nothing written (as give)'); }
  { // the boss's first clear: the stage's reward and the chapter reward in the one pay; the Banker owned already takes its pieces
    const boss = CAREER.chapters[0].stages[9].first, reward = CAREER.chapters[0].reward, n = (l, k) => l.find(d => d.kind === k)?.n ?? 0, bank = reward.find(d => d.kind === 'piece');
    for (const owned of [['house'], ['house', bank.id]]) {
      start({ coins: 5, owned }, { diamonds: 1 }); const a = await app(), r = a.careerDone('garage-10', 1, PAY), [p, s] = onDisk(), wild = reward.find(d => d.kind === 'wild');
      eq([r.saved, r.first, r.drops.slice(1), p.coins, s.cases.held.tour.length, s.pieces[bank.id], s.wild[wild.rarity], s.diamonds, p.owned], [true, true, [...boss, ...reward], 5 + PAY.coins + n(boss, 'coins'), n(boss, 'case'), bank.n, wild.n, 1 + star + n(reward, 'diamonds'), owned],
        `a first clear with the ${owned.length > 1 ? 'Banker owned' : 'Banker not owned'}: its coins and Tour Case, the Banker's pieces, the wild pieces and the diamonds, in one pay`);
      eq([a.careerDone('garage-10', 1, PAY).drops, onDisk()[1].cases.held.tour.length, onDisk()[1].pieces[bank.id]], [[], n(boss, 'case'), bank.n], 'beaten again: nothing of it twice');
      const shown = a.newCues(reward); // the reward screen (ChapterReward.tsx): the pieces that complete the Banker hand it over
      eq([shown.filter(d => d.kind === 'cue').map(d => d.id), onDisk()[0].owned.filter(id => id === bank.id).length, onDisk()[1].pieces[bank.id] ?? 0], owned.length > 1 ? [[], 1, bank.n] : [[bank.id], 1, 0],
        owned.length > 1 ? 'the Banker owned: its pieces only, no second Banker' : 'the Banker not owned: unlocked by its pieces, shown as the cue');
    } }
  { // the app died on the results, or the player left them by Home: the reward screen never opened, so nothing handed the boss's cue over
    const boss = CAREER.chapters.slice(0, 5).map((c, i) => [`${c.id}-10`, c.reward.find(d => d.kind === 'piece'), i]);
    for (const [id, bank] of boss) {
      start(); (await app()).careerDone(id, 1, PAY); const a = await app();
      eq([a.profile().owned.includes(bank.id), a.stash().pieces[bank.id]], [false, bank.n], `${id}: its pieces are saved, the cue still locked`);
      a.bossCues(); const files = [disk.get('profile.json'), disk.get('stash.json')];
      eq([a.profile().owned.includes(bank.id), onDisk()[0].owned.includes(bank.id), onDisk()[1].pieces[bank.id] ?? 0], [true, true, 0], `${id}: the next menu unlocks ${bank.id} for them`);
      const b = await app(); b.bossCues(); eq([disk.get('profile.json'), disk.get('stash.json')], files, `${id}: again writes nothing`);
    }
    start({}, { pieces: { banker: 15 } }); const c = await app(), files = [disk.get('profile.json'), disk.get('stash.json')]; c.bossCues();
    eq([disk.get('profile.json'), disk.get('stash.json')], files, 'the boss not beaten: pieces from cases stay the player\'s to spend'); }
  { // Vesper's first clear (#329): the chapter 6 reward through give, the Heirloom itself; owned already, its pieces instead (levels.alreadyOwned)
    const { LEVELS } = await import('./economy.ts'), reward = CAREER.chapters[5].reward, cue = reward.find(d => d.kind === 'cue');
    eq(cue.id, 'heirloom', 'the chapter reward is the Heirloom');
    for (const owned of [['house'], ['house', 'heirloom']]) {
      start({ coins: 5, owned }, { diamonds: 1 }); const a = await app(), r = a.careerDone('penthouse-10', 1, PAY), [p, s] = onDisk();
      eq([r.saved, r.first, p.owned, s.pieces.heirloom ?? 0], [true, true, ['house', 'heirloom'], owned.length > 1 ? LEVELS.unlockPieces[cue.rarity] : 0], owned.length > 1 ? 'the Heirloom owned: its unlock count in its pieces' : 'the Heirloom given');
      const tile = owned.length > 1 ? { kind: 'piece', id: 'heirloom', n: LEVELS.unlockPieces[cue.rarity], rarity: cue.rarity } : cue; // #400: the tiles show what was given
      eq([r.drops.filter(d => d.id === 'heirloom'), r.reward], [[tile], reward.map(d => (d === cue ? tile : d))], owned.length > 1 ? 'owned: the drops and the reward screen show its pieces, not a new cue' : 'not owned: the cue');
      eq([a.careerDone('penthouse-10', 1, PAY).drops, a.careerDone('penthouse-10', 1, PAY).reward], [[], []], 'beaten again: no second reward');
    }
    start({ coins: 5, owned: ['house', 'heirloom'] }, { levels: { heirloom: 10 } }); const a = await app(), r = a.careerDone('penthouse-10', 1, PAY), boss = CAREER.chapters[5].stages[9].first; // #403
    const tile = { kind: 'coins', n: LEVELS.unlockPieces[cue.rarity] * LEVELS.maxedPieceCoins[cue.rarity] }, shown = reward.map(d => (d === cue ? tile : d)), coins = l => l.reduce((n, d) => n + (d.kind === 'coins' ? d.n : 0), 0);
    eq([r.saved, r.drops.slice(1), r.reward, onDisk()[0].coins], [true, [...boss, ...shown], shown, 5 + PAY.coins + coins(boss) + coins(shown)],
      'the Heirloom owned at level 10: its pieces paid as coins, and the drops and the reward screen show the coins'); }
  { start(); const a = await app();
    eq([a.careerLive(live), onDisk()[1].career.live, a.stash().career.live], [true, live, live], 'the match in play is saved in the stash, beside the record');
    eq([a.careerLive({ ...live, score: [1, 0] }), onDisk()[1].career.live.score, a.stash().career.live.score], [true, [1, 0], [1, 0]], 'saved again at each strike');
    globalThis.__fail = 'stash.new.json';
    eq([a.careerLive(live), a.stash().career.live.score, onDisk()[1].career.live.score], [false, [1, 0], [1, 0]], 'not saved: memory stays as on disk');
    globalThis.__fail = undefined; }
  { const k = { stars: { 'garage-1': 1 }, fails: { 'garage-2': CAREER.sitOut.fails }, out: [] }, [p0, s0] = start({ coins: 5 }, { diamonds: 1, career: k }), a = await app(); // sitting out (career/progress.ts satOut)
    eq([a.careerOut('garage-3'), onDisk()], [false, [p0, s0]], 'a stage that cannot be sat out: nothing written');
    globalThis.__fail = 'stash.new.json';
    eq([a.careerOut('garage-2'), a.stash().career.out, onDisk()[1].career.out], [false, [], []], 'not saved: memory stays as on disk');
    globalThis.__fail = undefined;
    eq([a.careerOut('garage-2'), onDisk()[1].career, onDisk()[0], onDisk()[1].diamonds], [true, { ...k, out: ['garage-2'] }, p0, 1], 'saved: on the out list with no star, and nothing paid');
    const files = (start({ coins: 5 }, { career: k }), disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true })), disk.set('stash.json', JSON.stringify({ ...onDisk()[1], wait: true })), [disk.get('profile.json'), disk.get('stash.json')]), b = await app();
    eq([b.careerOut('garage-2'), [disk.get('profile.json'), disk.get('stash.json')]], [false, files], 'a waiting stash: refused, as Play is'); }
  ok('a Career try: one pay, the stash first; the first clear once, across a failed first save, a failed second save and a crash between them');
}
{ // income on the pay path (income.ts): each faucet paid in its pay's own save, once; a failed save pays nothing
  const disk = globalThis.__disk; disk.clear(); globalThis.__fail = undefined;
  const { readStash } = await import('./stash.ts'), I = await import('./income.ts');
  let fresh = 0; const app = () => import(`../progress.ts?income${++fresh}`), onDisk = () => [readProfile(disk.get('profile.json') ?? null), readStash(disk.get('stash.json') ?? null)];
  const start = (p = {}, s) => { disk.clear(); disk.set('profile.json', JSON.stringify({ ...NEW, ...p })); if (s) disk.set('stash.json', JSON.stringify({ ...readStash(null), ...s })); };
  const xpAt = l => { let x = 0; for (let k = 1; k < l; k++) x += 200 + 50 * (k - 1); return x; };
  { const a = await app();
    for (const f of ['stash.new.json', 'profile.new.json']) { globalThis.__fail = f; eq([a.dayWin('2026-12-14'), onDisk()[0].coins, onDisk()[1].diamonds, a.stash().lastDay], [[], 0, 0, ''], `${f} fails: no first win paid, its day not marked`); }
    globalThis.__fail = undefined;
    eq([a.dayWin('2026-12-14')?.length, onDisk()[0].coins, onDisk()[1].diamonds, onDisk()[1].lastDay, onDisk()[1].winDays], [2, 1000, 3, '2026-12-14', 1], 'the next win that day: paid once, through give');
    eq([a.dayWin('2026-12-14'), a.dayWin('2026-12-13'), onDisk()[0].coins], [[], [], 1000], 'the same day, the device day set back: nothing');
    for (const d of [16, 18, 19, 22, 23]) a.dayWin(`2026-12-${d}`);
    eq([onDisk()[1].winDays, onDisk()[1].cases.held.tour], [6, []], 'six win-days, not in a row: no week card yet');
    eq([a.dayWin('2026-12-29').map(d => d.case ?? d.kind), onDisk()[1].cases.held.tour], [['coins', 'diamonds', 'tour'], [1]], 'the 7th: a Tour Case, held at the player\'s band'); }
  { start({ xp: xpAt(4) + 10 }, { paid: 4 }); const a = await app(), g = a.award({ xp: xpAt(10) - xpAt(4), coins: 0 });
    eq([g.saved, g.drops, onDisk()[1].cases.held], [true, [{ kind: 'cue', id: 'ratchet', n: 1, rarity: CUES.ratchet.rarity }, { kind: 'diamonds', n: 24 }, { kind: 'case', case: 'hard', n: 1 }, { kind: 'case', case: 'tour', n: 1 }], { soft: [], hard: [2], tour: [2] }], 'levels 5 to 10: level 8\'s Ratchet, their diamonds, a Hard Case and a Tour Case, held at the band of the level the pay reached (as sim.mjs holds them)');
    eq([g.bonus, I.resultsRow(g.drops, g)], [750, { tiles: [{ kind: 'cue', id: 'ratchet', n: 1, rarity: CUES.ratchet.rarity }, { kind: 'diamonds', n: 24 }], rest: '+750 coins, +1 Tour Case, +1 Hard Case', up: true }], 'on Results: two tiles beside the level-up\'s own, the cue and the diamonds first, the rest (its coins too) in words');
    start({ xp: xpAt(5) - 10 }, { paid: 4 }); const k = (await app()).careerDone('garage-2', 0, { xp: 20, coins: 0 });
    eq([k.saved, k.drops.filter(d => d.kind === 'case'), onDisk()[1].cases.held.hard], [true, [{ kind: 'case', case: 'hard', n: 1 }], [1]], 'a Career try that reaches level 5: its Hard Case in the try\'s save, a drop for the card');
    start({ xp: xpAt(10) }, { paid: 9, casesPaid: 9 }); const crash = (await app()).award({ xp: 1, coins: 0 }); // a crash left the profile at 10 and the stash at 9
    eq([crash.drops.filter(d => d.kind === 'case'), onDisk()[1].cases.held.tour, onDisk()[1].casesPaid], [[{ kind: 'case', case: 'tour', n: 1 }], [2], 10], 'a level case a crash left owed: paid at the next pay');
    eq([(await app()).award({ xp: 1, coins: 0 }).drops, onDisk()[1].cases.held.tour], [[], [2]], 'and never twice');
    start({ xp: xpAt(30) }); const b = await app(), back = b.award({ xp: 1, coins: 0 });
    eq([back.drops, onDisk()[1].paid, onDisk()[1].cases.held.hard], [[{ kind: 'diamonds', n: 152 }], 30, []], 'an old save at level 30: its level diamonds paid back (migration.backPay), and no level cases');
    start({ xp: xpAt(50) + 2599 }, { paid: 50 }); const c = await app();
    eq([c.award({ xp: 1, coins: 0 }).drops, onDisk()[1].paid, c.award({ xp: 2600, coins: 0 }).drops, onDisk()[1].paid], [[{ kind: 'diamonds', n: 10 }], 51, [{ kind: 'diamonds', n: 10 }], 52], 'past 50: a lap of 2,600 XP pays 10, and paid counts on');
    start({ xp: 150000 }); const d = await app(), at = JSON.parse(readFileSync(new URL('../../scripts/economy.json', import.meta.url), 'utf8')).migration.backPay.diamondsAtLevel;
    eq([d.award({ xp: 2600, coins: 0 }).drops, onDisk()[1].paid], [[{ kind: 'diamonds', n: at[50] + 10 }], 82], 'an old save with 150,000 XP: the back pay of level 50 and the one lap of this pay, no laps back');
    start({ xp: 150000 }, { paid: 50 }); eq((await app()).award({ xp: 1, coins: 0 }).drops, [], 'a stash paid to 50: no laps back'); }
  { start({}, {}); const a = await app(), pay = () => a.award({ xp: 0, coins: 30 }, undefined, undefined, undefined, undefined, I.starsPay(a.stash(), 23, 24));
    globalThis.__fail = 'profile.new.json'; eq([pay(), onDisk()[1].diamonds, onDisk()[1].starsPaid, a.stash().starsPaid, onDisk()[0].coins].map((x, i) => (i ? x : [x.saved, x.drops])), [[false, []], 0, -1, -1, 0], 'the profile not saved: the stash is not written, no star pay, no mark, nothing for the card');
    globalThis.__fail = 'stash.new.json'; eq([pay(), onDisk()[1].diamonds, onDisk()[0].coins].map((x, i) => (i ? x : [x.saved, x.drops])), [[false, []], 0, 0], 'the stash not saved: no star pay, no coins, nothing for the card');
    globalThis.__fail = undefined; const g = pay();
    eq([g.saved, g.drops, onDisk()[1].diamonds, onDisk()[1].cases.held.soft, onDisk()[1].starsPaid], [true, [{ kind: 'diamonds', n: 4 }, { kind: 'case', case: 'soft', n: 1 }], 4, [1], 24], 'saved: the 24th star pays with the stars\' own pay, its drops for the card');
    eq([pay().drops, onDisk()[1].diamonds], [[], 4], 'and never twice');
    eq([a.featsDone({ heater: 1 }, true).drops, onDisk()[1].diamonds, onDisk()[1].featsPaid], [[{ kind: 'cue', id: 'aura', n: 1, rarity: CUES.aura.rarity }, { kind: 'diamonds', n: 15 }], 19, 1], 'a full feat: its cue, and 15 diamonds in the feats\' save');
    eq([a.featsDone({ heater: 1 }, true).drops, onDisk()[1].diamonds], [[], 19], 'a feat full already pays nothing again'); }
  { const old = { xp: 0, coins: 50, trophies: [3, 0, 0, 0], feats: { heater: { play: 1, scen: 0 }, giant: { play: 1, scen: 0 } } };
    start(old, { diamonds: 7 }); const a = await app();
    a.featsDone({ reel: 1 }, true); a.award({ xp: 0, coins: 30 }, undefined, undefined, undefined, undefined, I.starsPay(a.stash(), 24, 25));
    a.award({ xp: 50, coins: 0 }, undefined, undefined, undefined, undefined, I.lessonsPay(a.stash(), 10, 10)); a.payRun({ seed: 9, earned: { xp: 40, coins: 10 }, medal: [0, 2] });
    eq([onDisk()[1].diamonds, onDisk()[1].cases.held, onDisk()[1].wild, onDisk()[0].coins], [7, { soft: [], hard: [], tour: [] }, [0, 0, 0, 0], 90], 'an old save (two full feats, 24 stars, 10 lessons, a Club gold): no mode pays anything back');
    eq([a.payRun({ seed: 10, earned: { xp: 0, coins: 0 }, medal: [2, 3] }).drops, onDisk()[1].wild, onDisk()[1].medalsPaid], [[{ kind: 'diamonds', n: 70 }, { kind: 'wild', rarity: 2, n: 4 }], [0, 0, 4, 0], [-1, -1, 3, -1]], 'a first Masters gold: all three medals and its wild pieces'); }
  { start({ xp: xpAt(3) + 10, coins: 40 }, { paid: 3, diamonds: 2 }); const a = await app(), was = a.profile(), files = [disk.get('profile.json'), disk.get('stash.json')];
    const g = a.award({ xp: 20, coins: 5 });
    eq([g.saved, g.drops, a.profile(), disk.get('stash.json')], [true, [], gain(was, { xp: 20, coins: 5 }).profile, files[1]], 'a pay that earns no new reward: coins and XP as before, the stash not written');
    eq([a.featsDone({ reel: 1 }, true).drops, disk.get('stash.json')], [[], files[1]], 'and a feat count short of full'); }
  { start({ coins: 5000, owned: ['house', 'ironwood', 'ratchet', 'whisper'] }, { levels: { ironwood: 6, ratchet: 6, whisper: 5 }, pieces: { whisper: 999 } }); const a = await app();
    eq([a.levelUpCue('whisper'), onDisk()[1].levels.whisper, onDisk()[1].diamonds, onDisk()[1].featsPaid], [true, 6, 15, 1], 'the cue level that fills Tuningmaxxing pays its 15 diamonds in the level-up\'s save'); }
  { // a waiting stash (a linked device with no stash file, progress.ts boot): the pull replaces its marks, so it pays no income, as give refuses
    start({ xp: xpAt(5) - 10 }, { wait: true, paid: 4, casesPaid: 4, starsPaid: 23, featsPaid: 0, medalsPaid: [-1, -1, -1, -1] });
    disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true }));
    const a = await app(), s0 = a.stash(), g = a.award({ xp: 20, coins: 0 }, undefined, undefined, undefined, undefined, I.starsPay(a.stash(), 23, 24));
    const r = a.payRun({ seed: 9, earned: { xp: 0, coins: 0 }, medal: [0, 3] }), f = a.featsDone({ heater: 1 }, true);
    eq([s0.wait, g.saved, g.drops.map(d => d.kind), r.drops, f.drops, a.dayWin('2026-12-14')], [true, true, ['diamonds'], [], [{ kind: 'cue', id: 'aura', n: 1, rarity: CUES.aura.rarity }], []], 'no level case, no star pay, no medal, no wild pieces, no feat diamonds, no first win: only the level\'s diamonds, as play saves while waiting (and the feat\'s cue, which the profile holds)');
    const t = a.stash(); eq([t.casesPaid, t.starsPaid, t.featsPaid, t.medalsPaid, t.wild, t.cases.held.hard, t.lastDay, t.winDays], [4, 23, 0, [-1, -1, -1, -1], [0, 0, 0, 0], [], '', 0], 'and moves no income mark');
    disk.delete('account.json'); }
  ok('income on the pay path: once, in its pay\'s save, nothing back for an old save, nothing new for a pay with no new reward');
}
