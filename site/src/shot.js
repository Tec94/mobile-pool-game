// runout.win/shot/<id>: one shot on the site's table. A drag on the table or the dial aims, as in the game (src/shot/aim.ts),
// and the game's own verdict says if it was made (src/learn/lessons.ts). Made, it can be sent on with the tries it took.
import { CUE, strike } from '../../src/physics/engine.ts';
import { lessonTable, newLessonRec, noteLesson, verdict } from '../../src/learn/lessons.ts';
import { advance, newLook } from '../../src/render/balls.ts';
import { shotTip } from '../../src/render/tip.ts';
import { aimGuide, dialTurn, DRAG, nudge, swing } from '../../src/shot/aim.ts';
import { CUES } from '../../src/progress/cues.ts';
import { firstRef, pageRef, sharer, tracker } from './join.mjs';
import { calm, makeTable, scene, stroke } from './table.js';
import { made, SHOTS } from './shots.mjs';

const $ = id => document.getElementById(id), l = SHOTS.find(s => s.id === document.body.dataset.shot), DEG = Math.PI / 180;
const table = makeTable($('table'), $('felt'), 12, 0.3), say = $('say'), dial = $('dial'), power = $('power'), shoot = document.querySelector('#controls button');
const v = { B: [], ids: [], look: null, ring: l.goal.pocket }, tip = shotTip(l.ref.tip);
let ang = l.ref.ang + l.start * DEG, tries = 0, state, swingAt, rec, t, acc, pace, sc;

const shot = () => ({ ang, speed: +power.value * CUE.maxSpeed, ...tip });
function aim(to = ang) {
  ang = to; const c = v.B[0], deg = ((-ang / DEG % 360) + 360) % 360;
  v.guide = aimGuide(v.B, shot(), CUES.house.aim);
  v.cue = { x: c.x, y: c.y, ang, elev: tip.elev, back: +power.value * 0.22, a: 1 };
  dial.style.setProperty('--turn', `${-ang / 0.0012}px`); dial.setAttribute('aria-valuenow', Math.round(deg * 10) / 10); dial.setAttribute('aria-valuetext', `${deg.toFixed(1)} degrees`);
  if (sc) sc.dirty = true;
}
function rackUp() { Object.assign(v, lessonTable(l), { puff: null }); v.look = newLook(v.B); state = 'aim'; shoot.disabled = false; aim(); }

// The aim: a drag turns the cue about the cue ball, a tap points it. The dial under the table turns it finely.
const pull = (el, move, tap) => {
  let from = null, far = 0;
  el.addEventListener('pointerdown', e => { if (state !== 'aim' || from) return; el.setPointerCapture(e.pointerId); from = e; far = 0; });
  el.addEventListener('pointermove', e => { if (!from || e.pointerId !== from.pointerId || state !== 'aim') return; far = Math.max(far, Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY)); move(from, e); from = e; });
  for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, e => { if (from?.pointerId !== e.pointerId) return; if (end === 'pointerup' && far < DRAG && state === 'aim') tap?.(e); from = null; });
};
const about = e => { const [x, y] = table.toTable(e), c = v.B[0]; return [Math.atan2(y - c.y, x - c.x), Math.hypot(y - c.y, x - c.x) * table.felt.clientWidth / 2.5]; };
pull(table.felt, (a, b) => { const [p] = about(a), [q, far] = about(b); aim(swing(ang, p, q, far)); }, e => aim(about(e)[0]));
pull(dial, (a, b) => aim(dialTurn(ang, b.clientX - a.clientX).aim));
dial.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d || state !== 'aim') return; e.preventDefault(); aim(nudge(ang, d * (e.shiftKey ? 10 : 1))); });
power.value = l.ref.power; power.oninput = () => { if (state === 'aim') aim(); };

$('controls').onsubmit = e => {
  e.preventDefault(); if (state !== 'aim') return;
  const s = shot(); state = 'swing'; shoot.disabled = true; v.guide = null; rec = newLessonRec(); acc = 0; pace = 1; tries++; track.add('demo', 'shoot');
  swingAt = stroke(v, table, s, +power.value, () => { strike(v.B[0], s); state = 'run'; });
};
function judge() {
  const { ok } = verdict(l, rec, v.B[0]);
  if (!ok) { say.textContent = tries > 1 ? l.how : rec.pots.some(p => !p.id) ? 'The cue ball went in.' : 'Missed.'; state = 'rest'; t = 0; return; }
  state = 'made'; say.textContent = made(tries);
  $('controls').hidden = true; $('end').hidden = false; $('end').querySelector('button, a').focus({ preventScroll: true });
}
sc = scene(table, (ms, me) => {
  if (state === 'aim') { if (me.dirty) { table.draw(v); me.dirty = false; } return; }
  if (v.cue.a > 0) swingAt(ms);
  if (state === 'run') {
    const want = !calm && v.B.some(b => b.on && (b.z || 0) > 0.002) ? 0.33 : 1; pace += (want - pace) * Math.min(1, ms / 60); // as the home page: a hop runs slow, so the eye can follow it
    acc += ms * pace; const n = Math.floor(acc); acc -= n;
    if (!advance(v.B, v.look, n, true, ev => noteLesson(rec, ev, v.B, v.ids))) judge();
  } else { advance(v.B, v.look, ms, false); if (state === 'rest' && (t += ms) > 1100) rackUp(); }
  table.draw(v);
});

let ref = pageRef(new URLSearchParams(location.search).get('ref') || '');
try { ref = firstRef(sessionStorage.getItem('ref') || '', ref); if (ref) sessionStorage.setItem('ref', ref); } catch {} // storage blocked: this page's ref only
const track = tracker((url, body) => fetch(url, { method: 'POST', body, keepalive: true }).then(r => r.ok), crypto.randomUUID?.() || '', ref);
setInterval(track.flush, 30000); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') track.flush(); });
$('full').onclick = () => track.add('cta', 'play');
const send = $('send'), sender = () => sharer(navigator, `${location.origin}/shot/${l.id}?ref=share&n=${Math.min(tries, 99)}`, l.name);
if (sender()) send.onclick = () => { track.add('cta', 'share'); sender()(send.firstChild); }; else send.remove();
rackUp();
