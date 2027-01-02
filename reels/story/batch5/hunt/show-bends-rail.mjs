// Is there a rail route to the 3 on the bends-around table? Every flat stroke that touches the 3 first, and those that make it. node show-bends-rail.mjs
import { D, HOUSE, sim } from '../../../tools/lib.mjs';
const B = { 0: [0.8997, 0.2053], 3: [1.1347, 0.9961], 8: [1.68, 0.53], 9: [1.95, 0.87], 10: [0.9975, 0.5518], 12: [0.9367, 0.3299], 14: [1.5, 0.16], 15: [0.27, 0.2] };
for (const pw of [0.35, 0.6, 0.9]) { let hit = [], pot = []; for (let a = -180; a < 180; a += 0.25) { const r = sim(B, { ang: a * D, speed: pw * HOUSE.maxSpeed, a: 0, b: 0, elev: 0 }); if (r.first === 3) { hit.push(a); if (r.pots.some((p) => p.ball === 3) && !r.scratch) pot.push(a); } } console.log(pw, 'hits', hit.join(' '), '| makes', pot.join(' ')); }
