// Prints when each contact, rail and pot of every batch 4 stroke happens (s after the strike). node times.mjs
import { readFileSync } from 'node:fs'; import { table, shotOf } from '../../tools/sweep.mjs'; import { play } from '../../tools/lib.mjs';
const S = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url)));
export const events = (balls, s) => { const { B, ids } = table({ balls }), o = []; const ms = play(B, shotOf({ balls, tip: [0, 0], ...s }), (ev, _, ms) => { for (const e of ev) if (['bb', 'rail', 'pocket'].includes(e.t)) o.push([+((ms + 1) / 1000).toFixed(2), e.t, ids[e.a], ...(e.t === 'bb' ? [ids[e.b]] : [])].join(' ')); }); return `${o.join(' | ')} | rest ${ms / 1000}`; };
for (const [k, s] of Object.entries(S)) if (k !== '_') for (const [n, x] of s.answer ? [['answer', s.answer], ['trap', { power: s.answer.power, ...s.trap }]] : [['', s]]) console.log(k, n, events(s.balls, x));
