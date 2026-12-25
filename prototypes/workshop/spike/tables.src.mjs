// PROTOTYPE: the six demo tables, written in mm. find.mjs searches a clearing stroke for each and writes tables.js.
const w = v => Math.round(v * 10); // mm to wire units (0.1 mm)
const seg = (k, x0, y0, x1, y1) => [k, w(x0), w(y0), w(x1), w(y1)];
const dot = (k, x, y, r) => [k, w(x), w(y), w(r)];
const ball = (id, x, y) => [id, w(x), w(y)];
// goal kinds: 0 = pot ball `ball`, 1 = pot every ball; shots = strokes allowed. hint = [aim from, aim to] in radians for the search.
export const SRC = [
  { name: ['Round', 'the bend'], by: 'Marlow', plays: 412, clears: 131, hint: [-0.3, 0.3],
    balls: [ball(0, 400, 560), ball(9, 2010, 157), ball(3, 1500, 800), ball(5, 1250, 250)],
    pieces: [seg('w', 1750, 40, 1750, 760), ['t', w(800), w(560), w(1300), w(560), w(1700), w(420), w(1900), w(250)]],
    goal: { kind: 0, ball: 9, pocket: 255, shots: 1 } },
  { name: ['Hop', 'the fence'], by: 'Dee Dee', plays: 958, clears: 201, hint: [-0.5, 0.5],
    balls: [ball(0, 400, 300), ball(8, 2080, 140), ball(2, 1500, 760)],
    pieces: [seg('r', 900, 200, 900, 400), seg('w', 1150, 40, 1150, 620)],
    goal: { kind: 0, ball: 8, pocket: 255, shots: 1 } },
  { name: ['Brass', 'pinball'], by: 'Okafor', plays: 1630, clears: 212, hint: [-1.2, 0.2],
    balls: [ball(0, 300, 860), ball(5, 1118, 150), ball(11, 1700, 700)],
    pieces: [dot('b', 800, 420, 30), dot('b', 1450, 480, 30), dot('p', 1118, 560, 22), dot('p', 620, 220, 18), seg('w', 560, 700, 1000, 700)],
    goal: { kind: 0, ball: 5, pocket: 255, shots: 1 } },
  { name: ['One way', 'in'], by: 'Tamsin', plays: 287, clears: 44, hint: [0, 0.5],
    balls: [ball(0, 500, 560), ball(9, 2060, 960), ball(6, 1200, 300)],
    pieces: [seg('w', 1600, 400, 2200, 400), seg('w', 1600, 400, 1600, 700), seg('g', 1600, 700, 1600, 1080)],
    goal: { kind: 0, ball: 9, pocket: 255, shots: 1 } },
  { name: ['Three', 'in a row'], by: 'Runout', plays: 5210, clears: 2970, hint: [-1.6, 1.6],
    balls: [ball(0, 600, 560), ball(1, 1900, 200), ball(2, 1118, 900), ball(3, 1900, 900)],
    pieces: [],
    goal: { kind: 1, ball: 0, pocket: 255, shots: 3 } },
  { name: ['Slide', 'and pot'], by: 'Marlow', plays: 77, clears: 9, hint: [0.3, 1.3],
    balls: [ball(0, 350, 250), ball(9, 1118, 1030), ball(4, 900, 560), ball(7, 1300, 560)],
    pieces: [seg('w', 700, 480, 1500, 480), ['t', w(600), w(700), w(600), w(950), w(800), w(1030), w(950), w(1030)], seg('r', 1700, 330, 1700, 120)],
    goal: { kind: 0, ball: 9, pocket: 255, shots: 1 } },
].map(t => ({ table: 8, proof: [], ...t }));
