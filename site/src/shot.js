// runout.win/shot/<id>: one shot on the site's table. A drag on the table or the dial aims, as in the game (src/shot/aim.ts),
// and the game's own verdict says if it was made (src/learn/lessons.ts). Made, it can be sent on with the tries it took.
import { CUE, strike } from '../../src/physics/engine.ts';
import { lessonTable, newLessonRec, noteLesson, verdict } from '../../src/learn/lessons.ts';
import { advance, newLook } from '../../src/render/balls.ts';
import { shotTip } from '../../src/render/tip.ts';
import { aimGuide, dialTurn, DRAG, nudge, swing, tapAim } from '../../src/shot/aim.ts';
import { firstRef, pageRef, sharer, tracker } from './join.mjs';
import { calm, makeTable, scene, stroke } from './table.js';
import { AIM, made, sent, SHOTS, why } from './shots.mjs';

const $ = id => document.getElementById(id), l = SHOTS.find(s => s.id === document.body.dataset.shot), DEG = Math.PI / 180;
const table = makeTable($('table'), $('felt'), 12, 0.3), say = $('say'), dial = $('dial'), beat = +document.body.dataset.beat; // the heading, the fine dial, and the tries to beat
const v = { B: [], ids: [], look: null, ring: l.goal.pocket, gold: l.balls.findIndex(b => b[0] === l.goal.pot) + 1 }, tip = shotTip(l.ref.tip);
const home = l.ref.ang + l.start * DEG;
let ang = home, turn = calm ? -1 : 0, tries = 0, fine = false, state, swingAt, rec, t, acc, ran, pace, hit, skip, cueRan, sc;

const shot = () => ({ ang, speed: l.ref.power * CUE.maxSpeed, ...tip });
function aim(to = ang) {
  ang = to; const c = v.B[0], deg = ((-ang / DEG % 360) + 360) % 360;
  v.guide = aimGuide(v.B, shot(), l.aim ?? AIM, undefined, undefined, false, 1, l.guide);
  v.cue = { x: c.x, y: c.y, ang, elev: tip.elev, back: l.ref.power * 0.22, a: 1 };
  dial.style.setProperty('--turn', `${-ang / 0.0012}px`); dial.setAttribute('aria-valuenow', Math.round(deg * 10) / 10); dial.setAttribute('aria-valuetext', `${deg.toFixed(1)} degrees`);
  if (sc) sc.dirty = true;
}
function rackUp() { Object.assign(v, lessonTable(l), { puff: null }); v.look = newLook(v.B); state = 'aim'; aim(); }

// The page opens with one turn of the cue, out and back: it shows that the cue can be turned. The first touch or key ends it.
const still = () => { if (turn >= 0) { turn = -1; aim(home); } };
// The aim: a drag turns the cue about the cue ball, a tap points it. The dial under the table turns it finely, and a tap on
// its left or right half by a tenth of a degree. While a miss is on show, a touch sets the balls up
// again at once; that touch can drag, but its tap does not aim: the last aim may be a hair off.
const pull = (el, move, tap) => {
  let from = null, x0, y0, far = 0; // far = from where the finger came down: a slow drag moves a pixel at a time
  el.addEventListener('pointerdown', e => { still(); const again = state === 'rest'; if (again) rackUp(); if (state === 'run') skip = true; if (state !== 'aim' || from || e.button) return; el.setPointerCapture(e.pointerId); from = e; x0 = e.clientX; y0 = e.clientY; far = again ? DRAG : 0; });
  el.addEventListener('pointermove', e => { if (!from || e.pointerId !== from.pointerId || state !== 'aim') return; far = Math.max(far, Math.hypot(e.clientX - x0, e.clientY - y0)); move(from, e); from = e; });
  for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, e => { if (from?.pointerId !== e.pointerId) return; if (end === 'pointerup' && far < DRAG && state === 'aim') tap?.(e); from = null; });
};
const about = e => { const [x, y] = table.toTable(e), c = v.B[0]; return [Math.atan2(y - c.y, x - c.x), Math.hypot(y - c.y, x - c.x) * table.felt.clientWidth / 2.5]; };
pull(table.felt, (a, b) => { const [p] = about(a), [q, far] = about(b); aim(swing(ang, p, q, far)); }, e => aim(tapAim(ang, fine, about(e)[0])));
pull(dial, (a, b) => { fine = true; aim(dialTurn(ang, b.clientX - a.clientX).aim); }, e => { fine = true; const r = dial.getBoundingClientRect(); aim(nudge(ang, Math.sign(e.clientX - r.left - r.width / 2))); });
dial.addEventListener('keydown', e => { still(); if (e.key === 'Enter') return $('controls').requestSubmit(); const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d || state !== 'aim') return; e.preventDefault(); aim(nudge(ang, d * (e.shiftKey ? 10 : 1))); });

$('controls').onsubmit = e => {
  e.preventDefault(); still(); if (state === 'rest') return rackUp(); if (state === 'run') skip = true; if (state !== 'aim') return;
  const s = shot(); state = 'swing'; say.textContent = ''; v.guide = null; rec = newLessonRec(); acc = ran = 0; pace = 1; hit = skip = false; v.trail = null; tries++; track.add('demo', 'shoot');
  swingAt = stroke(v, table, s, l.ref.power, () => { strike(v.B[0], s); state = 'run'; cueRan = [[v.B[0].x, v.B[0].y]]; v.trail = [v.gold, [[v.B[v.gold].x, v.B[v.gold].y]]]; });
};
function judge() {
  const { ok, say: because } = verdict(l, rec, v.B[0]);
  if (!ok) { if (!hit) v.trail = [0, cueRan]; say.textContent = why(l, because, rec, hit); state = 'rest'; t = 0; return; }
  state = 'made'; say.textContent = made(tries, beat);
  $('controls').hidden = true; $('end').hidden = false; $('end').querySelector('button, a').focus({ preventScroll: true });
}
sc = scene(table, (ms, me) => {
  if (state === 'aim') {
    if (turn >= 0) { turn += ms; const q = (turn - 500) / 1100; if (q >= 1) still(); else if (q > 0) aim(home + 6 * DEG * Math.sin(q * Math.PI) ** 2); }
    if (me.dirty) { table.draw(v); me.dirty = false; } return; }
  if (state === 'made' && !(v.cue.a > 0) && !v.look.fx.length && !me.dirty) return; // all at rest
  me.dirty = false;
  if (v.cue.a > 0) swingAt(ms);
  if (state === 'run') {
    // A hop runs slow, so the eye can follow it, as on the home page. Once the ball to pot is down or at rest, or the cue ball has run 3 s and not met it, the rest runs fast: only the last rolls are left. A touch or Shoot during the roll does the same.
    const g = v.B[v.gold], rolls = g.on && Math.hypot(g.vx, g.vy) > 0.005; hit ||= rolls;
    if (rolls) v.trail[1].push([g.x, g.y]); if (v.B[0].on) cueRan.push([v.B[0].x, v.B[0].y]);
    const want = skip ? 8 : !calm && v.B.some(b => b.on && (b.z || 0) > 0.002) ? 0.33 : !v.B[0].on || !g.on || (!rolls && (hit || ran > 3000)) ? 4 : 1; pace += (want - pace) * Math.min(1, ms / 60);
    acc += ms * pace; const n = Math.floor(acc); acc -= n; ran += n;
    if (!advance(v.B, v.look, n, true, ev => noteLesson(rec, ev, v.B, v.ids))) judge();
  } else { advance(v.B, v.look, ms, false); if (state === 'rest' && (t += ms) > 1100) rackUp(); }
  table.draw(v);
});

let ref = pageRef(new URLSearchParams(location.search).get('ref') || '');
try { ref = firstRef(sessionStorage.getItem('ref') || '', ref); if (ref) sessionStorage.setItem('ref', ref); } catch {} // storage blocked: this page's ref only
const track = tracker((url, body) => fetch(url, { method: 'POST', body, keepalive: true }).then(r => r.ok), crypto.randomUUID?.() || '', ref);
setInterval(track.flush, 30000); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') track.flush(); });
$('full').onclick = () => track.add('cta', 'play');
// Send: in the bar from the start, as some want a friend to try it before they have made it, and large once it is made, with the tries.
for (const b of document.querySelectorAll('.send')) {
  const share = () => { const n = state === 'made' ? tries : 0; return sharer(navigator, location.origin + sent(l, n), `${l.name} ${n ? `${made(n)} ` : ''}Can you?`); };
  if (share()) { b.hidden = false; b.onclick = () => { track.add('cta', 'share'); share()(b.firstChild); }; } else b.remove();
}
$('controls').hidden = false; rackUp();
