// The shots of runout.win/shot/<id>: one table, one goal, played on the page's own table (shot.js) and judged by the
// game's own verdict (src/learn/lessons.ts). The player sets the aim and the power; the tip of each shot is fixed.
// Each ref makes its shot on the engine, and a near aim does too (test/shot.test.mjs), so a newcomer can make it.
// start = degrees the cue is turned from ref when the page opens: a miss, so the shot is never made by pressing Shoot.
const flat = { x: 0, y: 0, elev: 0 };
export const SHOTS = [
  { id: 'bank', name: 'Bank the 1.', say: 'Send the 1 off a cushion into the marked pocket.', how: 'It comes off the cushion at the angle it went in.', learn: 'bank-shots', start: 9,
    cue: [0.415, 0.358], balls: [[1, 0.364, 0.53]], goal: { pot: 1, pocket: 0 }, ref: { ang: 1.93845, power: 0.55, tip: flat } },
  { id: 'kick', name: 'Kick in the 1.', say: 'The 2 is in the way. Go off a cushion to pot the 1.', how: 'The 2 blocks the straight line.', learn: 'bank-shots', start: -11,
    cue: [0.92, 0.789], balls: [[1, 1.161, 0.444], [2, 1.056, 0.595]], goal: { pot: 1, pocket: 4, kick: true }, ref: { ang: 1.30005, power: 0.6, tip: flat } },
  { id: 'jump', name: 'Jump the 3.', say: 'Hop over the 3 and pot the 1.', how: 'Hit it hard, or it lands on the 3.', learn: 'jump-shot', start: 2.5,
    cue: [0.55, 0.8], balls: [[3, 0.885, 0.642], [1, 2.05, 0.13]], goal: { pot: 1, pocket: 1 }, ref: { ang: -0.4142, power: 1, tip: { x: 0, y: -0.5, elev: 38 } } },
  { id: 'masse', name: 'Round the 3.', say: 'Curve round the 3 and pot the 1.', how: 'Aim wide of the 3: it curves back.', learn: 'masse-shot', start: 5,
    cue: [0.5, 0.3], balls: [[3, 0.974, 0.234], [1, 2.08, 0.08]], goal: { pot: 1, pocket: 1 }, ref: { ang: 0.2588, power: 0.8, tip: { x: 0.6, y: 0, elev: 60 } } },
  { id: 'nine', name: 'Win it on the 9.', say: 'Hit the 1 first and pot the 9.', how: 'Send the 1 into the 9.', learn: '9-ball-rules', start: 4,
    cue: [0.578, 0.803], balls: [[1, 0.823, 0.723], [9, 0.978, 0.52]], goal: { first: 1, pot: 9, pocket: 4 }, ref: { ang: -0.1796, power: 0.5, tip: flat } },
];
export const made = n => (n === 1 ? 'Made first try.' : `Made in ${n} tries.`);
