// The shots of runout.win/shot/<id>: one table, one goal, played on the page's own table (shot.js) and judged by the
// game's own verdict (src/learn/lessons.ts). The player finds the aim; the power and the tip are the shot's.
// Each ref makes its shot on the engine with half a degree to spare on both sides (test/shot.test.mjs), as most who open a
// link have never played pool. start = degrees the cue is turned from ref when the page opens: a miss, so the shot is
// never made by pressing Shoot. guide = the aim line of one of the game's cues (aim.ts aimGuide trick): without it a bank,
// a kick or a combination is aimed blind. open = the heading's second line: what to do, in words a newcomer knows.
const flat = { x: 0, y: 0, elev: 0 };
export const SHOTS = [
  { id: 'bank', name: 'Bank the 1.', open: 'Off a cushion.', say: 'Send the 1 off a cushion into the marked pocket.', learn: 'bank-shots', start: -14, guide: 'banker',
    cue: [1.216, 0.644], balls: [[1, 1.068, 0.799]], goal: { pot: 1, pocket: 0 }, ref: { ang: 2.4097, power: 0.55, tip: flat } },
  { id: 'kick', name: 'Kick in the 1.', open: 'Cushion first.', say: 'The 2 is in the way. Go off a cushion to pot the 1.', learn: 'bank-shots', start: -9, guide: 'vernier',
    cue: [1.379, 0.787], balls: [[1, 1.107, 0.048], [2, 1.265, 0.477]], goal: { pot: 1, pocket: 4, kick: true }, ref: { ang: 1.7798, power: 0.5, tip: flat } },
  { id: 'jump', name: 'Jump the 3.', open: 'Then pot the 1.', say: 'Hop over the 3 and pot the 1.', learn: 'jump-shot', start: 7,
    cue: [0.668, 0.712], balls: [[3, 1.085, 0.528], [1, 2.175, 0.048]], goal: { pot: 1, pocket: 1 }, ref: { ang: -0.4078, power: 1, tip: { x: 0, y: -0.5, elev: 38 } } },
  { id: 'masse', name: 'Round the 3.', open: 'Then pot the 1.', say: 'Curve round the 3 and pot the 1.', learn: 'masse-shot', start: -12,
    cue: [0.856, 0.356], balls: [[3, 1.417, 0.224], [1, 2.168, 0.048]], goal: { pot: 1, pocket: 1 }, ref: { ang: 0.1688, power: 0.8, tip: { x: 0.6, y: 0, elev: 60 } } },
  { id: 'nine', name: 'Win it on the 9.', open: 'Hit the 1 first.', say: 'Hit the 1 first and pot the 9.', learn: '9-ball-rules', start: -9, guide: 'daybreak',
    cue: [0.955, 0.636], balls: [[1, 1.147, 0.291], [9, 1.141, 0.159]], goal: { first: 1, pot: 9, pocket: 4 }, ref: { ang: -0.9845, power: 0.4, tip: flat } },
];
export const why = say => say.split(/[.:] /)[0].replace(/\.?$/, '.'); // a verdict's reason, without the advice after it: two lines of the heading
export const sent = (shot, tries) => `/shot/${shot.id}?ref=share${tries ? `&n=${Math.min(tries, 99)}` : ''}`; // the link to send (shot.mjs reads n)
export const made = n => (n === 1 ? 'Made first try.' : `Made in ${n} tries.`);
