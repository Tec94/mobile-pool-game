// The waitlist page. The tables run the game's own engine (src/physics/engine.ts), turn the balls with the game's
// own code (src/render/balls.ts: advance) and show the game's own aim guide (src/shot/aim.ts: aimGuide). They are
// drawn on a 2D canvas to the same numbers as the app's Skia pictures. esbuild bundles this file to public/app.js.
import { breakSpot, CUE, P, rack, strike } from '../../src/physics/engine.ts';
import { CUE_IDS, CUES } from '../../src/progress/cues.ts';
import { advance, newLook } from '../../src/render/balls.ts';
import { zone } from '../../src/render/tip.ts';
import { aimGuide } from '../../src/shot/aim.ts';
import { C } from '../../src/theme.ts';
import { ALL, G, LENGTH } from '../../src/render/cues/art.ts';
import { busy, firstRef, joined, pageRef, say, send, sharer, token, tracker } from './join.mjs';
import { calm, makeTable, scene, stroke } from './table.js';
import { ball, POCKET, PRESETS, shotOf } from './presets.mjs';
import { BALLS as SPOTS, FILM, inView, NOW, ALSO, PLAN, PLANS, replays, shotFor, STEPS, when } from './roadmap.mjs';

const $ = id => document.getElementById(id);

// ---- Hero: a break, again and again. With reduced motion it is a still rack. ----
{
  const table = makeTable($('hero'), $('hero-felt'), 0, 0.5), v = { B: [], ids: [], look: null, cue: null }; // 0.5 m past the table: room for the cue's butt
  let state, t, swing;
  const AIM = [0, 0.006, -0.008]; let n = 0; // three breaks, a hair apart, so the loop does not look like a film
  function set() {
    const r = rack(8), [cx, cy] = breakSpot();
    v.B = [ball(cx, cy), ...r.map(q => ball(q[1], q[2]))]; v.ids = [0, ...r.map(q => q[0])]; v.look = newLook(v.B); v.puff = null;
    const shot = { ang: Math.atan2(r[0][2] - cy, r[0][1] - cx) + AIM[n++ % 3], speed: 0.9 * CUE.breakSpeed, a: 0, b: 0 };
    v.cue = { x: cx, y: cy, ang: shot.ang, elev: CUE.minElev, back: 0.02, a: 0 }; state = 'aim'; t = 0;
    swing = stroke(v, table, shot, 1, () => { strike(v.B[0], shot); state = 'run'; });
  }
  set();
  scene(table, (ms, sc) => {
    if (calm) { if (sc.dirty) { table.draw(v); sc.dirty = false; } return; }
    t += ms; v.fade = 1;
    if (state === 'aim') { // the cue comes in and draws back, then the stroke
      v.cue.a = Math.min(1, t / 200);
      if (t < 900) v.cue.back = 0.02 + 0.2 * (1 - (1 - Math.min(1, t / 700)) ** 3); else swing(ms);
    } else if (state === 'run') { swing(ms); if (!advance(v.B, v.look, ms, true)) { state = 'rest'; t = 0; } }
    else if (t > 3200) set();
    else { advance(v.B, v.look, ms, false); if (t > 2400) v.fade = Math.max(0, 1 - (t - 2400) / 500); }
    table.draw(v);
  });
}

// ---- The practice table ----
{
  const table = makeTable($('table'), $('table-felt'), 0, 0.5), v = { B: [], ids: [], look: null, ring: POCKET }, say = $('say');
  const inp = { elev: $('elev'), aim: $('aim'), power: $('power') }, shoot = $('shoot'), dot = $('dot'), pad = $('spin'), side = $('side').getContext('2d');
  const AIM_STAT = CUES.house.aim; // the guide is as long as the House Cue's in the game
  let p = PRESETS[1], st, state = 'aim', t = 0, sc, swing, acc = 0, pace = 1, down = [];

  const rackUp = () => { v.B = p.balls.map(q => ball(...q)); v.ids = p.ids; v.look = newLook(v.B); v.puff = null; state = 'aim'; shoot.disabled = false; guide(); };
  function guide() {
    const shot = shotOf(st), c = v.B[0];
    v.guide = aimGuide(v.B, shot, AIM_STAT);
    v.cue = { x: c.x, y: c.y, ang: shot.ang, elev: shot.elev, back: st.power * 0.22, a: 1 };
    if (sc) sc.dirty = true;
  }
  function show() { // the controls' pictures and labels
    $('zone').textContent = `${st.elev}° ${zone(st.elev)}`;
    dot.style.transform = `translate(${st.x * 26}px, ${-st.y * 26}px)`;
    const way = (n, lo, hi) => (n > 0.05 ? hi : n < -0.05 ? lo : ''); pad.setAttribute('aria-valuenow', Math.round(st.y * 100) / 100);
    pad.setAttribute('aria-valuetext', [way(st.y, 'Low', 'High'), way(st.x, 'left', 'right')].filter(Boolean).join(' ') || 'Center');
    const g = side, e = st.elev * Math.PI / 180, bx = 150, by = 112, r = 22, cx = bx - Math.cos(e) * r, cy = by - Math.sin(e) * r;
    g.clearRect(0, 0, 208, 150);
    g.strokeStyle = C.chalk + '66'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, by + r + 1); g.lineTo(200, by + r + 1); g.stroke();
    g.fillStyle = C.white; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
    const seg = (a, b, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx - Math.cos(e) * a, cy - Math.sin(e) * a); g.lineTo(cx - Math.cos(e) * b, cy - Math.sin(e) * b); g.stroke(); };
    seg(3, 9, C.accent, 5); seg(9, 16, C.white, 5); seg(16, 120, C.frame, 6); seg(120, 190, C.ink, 7);
  }
  function load(q, keep) {
    p = q; if (!keep) st = { ...q };
    inp.elev.value = st.elev; inp.aim.value = st.off; inp.power.value = st.power;
    for (const k of $('presets').children) k.setAttribute('aria-pressed', k.textContent === p.name);
    say.textContent = ''; show(); rackUp();
  }
  for (const q of PRESETS) {
    const k = document.createElement('button'); k.type = 'button'; k.textContent = q.name;
    k.onclick = () => load(q); $('presets').append(k);
  }
  const change = (k, val) => { if (state !== 'aim') return; st[k] = val; show(); guide(); };
  inp.elev.oninput = () => change('elev', +inp.elev.value);
  inp.aim.oninput = () => change('off', +inp.aim.value);
  inp.power.oninput = () => change('power', +inp.power.value);

  // Aim: a tap anywhere on the table points the cue there; a mouse can also drag. A finger that drags scrolls the page.
  const aimAt = e => {
    const [x, y] = table.toTable(e), c = v.B[0], off = (Math.atan2(y - c.y, x - c.x) - st.base) * 180 / Math.PI;
    change('off', ((off + 540) % 360) - 180); inp.aim.value = st.off;
  };
  table.felt.addEventListener('click', aimAt);
  table.felt.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.buttons & 1) aimAt(e); });

  // Spin: drag the dot on the cue ball. 1 = the miscue limit.
  const spinTo = (x, y) => {
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (m < 0.12) x = y = 0;
    st.x = x; st.y = y; show(); if (state === 'aim') guide();
  }, spin = e => { const q = pad.getBoundingClientRect(); spinTo((e.clientX - q.left - q.width / 2) / 26, -(e.clientY - q.top - q.height / 2) / 26); };
  pad.addEventListener('keydown', e => { // the keys move the dot a quarter of the way to the edge; Home puts it back in the middle
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], Home: [0, 0] }[e.key]; if (!d) return;
    e.preventDefault(); if (e.key === 'Home') return spinTo(0, 0);
    let x = Math.max(-1, Math.min(1, st.x + d[0] * 0.25)), y = Math.max(-1, Math.min(1, st.y + d[1] * 0.25)), r = (n, m) => Math.sign(n) * Math.sqrt(Math.max(0, 1 - m * m));
    if (Math.hypot(x, y) > 1) { if (d[1]) x = r(x, y); else y = r(y, x); } // at the rim the key moves the dot along its own axis: the other gives way
    spinTo(x, y);
  });
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); spin(e); });
  pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) spin(e); });

  shoot.onclick = () => {
    if (state !== 'aim') return;
    const shot = shotOf(st); state = 'swing'; shoot.disabled = true; v.guide = null; down = []; acc = 0; pace = 1;
    swing = stroke(v, table, shot, st.power, () => { strike(v.B[0], shot); state = 'run'; });
  };
  sc = scene(table, (ms, me) => {
    if (state === 'aim') { if (me.dirty) { table.draw(v); me.dirty = false; } return; }
    swing(ms);
    if (state === 'run') {
      // A hop is over in a fifth of a second: while a ball is in the air the table runs at a third of the speed, so the eye can follow it.
      const want = !calm && v.B.some(b => b.on && (b.z || 0) > 0.002) ? 0.33 : 1; pace += (want - pace) * Math.min(1, ms / 60);
      acc += ms * pace; const n = Math.floor(acc); acc -= n;
      if (!advance(v.B, v.look, n, true, ev => { for (const e of ev) if (e.t === 'pocket' || e.t === 'off') down.push(e.a); })) {
        const last = v.B.length - 1;
        say.textContent = down.includes(0) ? 'The cue ball left the table.' : down.includes(last) ? `The ${v.ids[last]} is down.` : 'Missed.'; // for a screen reader: the page shows it
        state = 'rest'; t = 0;
      }
    } else if (state === 'rest') { t += ms; advance(v.B, v.look, ms, false); if (t > 1300) { rackUp(); me.dirty = true; } }
    table.draw(v);
  });
  load(p);
}

// ---- The cues: all the app has (CUE_IDS) stand in a rack, each drawn by the app's own drawing (render/cues/art.ts). The one under the
// pointer, the finger or the arrow keys steps forward and its name, trick and stats show large. ----
{
  const rackEl = $('rack'), name = $('cue-name'), trick = $('cue-trick'), bars = $('cue-bars'), ids = CUE_IDS;
  rackEl.style.setProperty('--cues', ids.length);
  const W = 64, H = 420, K = 1.8, D = 2, room = c => Math.max(0.012, (c.tail || 0) * K + 0.006), art = id => ALL.find(c => c.name === CUES[id].name);
  const S = (H - 8) / (LENGTH + Math.max(...ids.map(id => room(art(id))))); // one scale for all: a cue with something on its end stands taller
  let at = -1, keyAt = 0, from = null;
  const pick = i => {
    if (i === at) return; at = i;
    if (rackEl.contains(document.activeElement)) rackEl.children[i].focus({ preventScroll: true }); // a pick by pointer takes the focus ring along
    [...rackEl.children].forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.tabIndex = j === i ? 0 : -1; }); // one stop for the Tab key: the arrows move in the rack
    const cue = CUES[ids[i]]; name.textContent = cue.name; trick.textContent = cue.trick || 'No trick'; trick.style.visibility = cue.trick ? '' : 'hidden'; // the plain cues: no chip, and the block keeps its height
    bars.querySelectorAll('u').forEach((u, k) => { const n = cue[['power', 'spin', 'aim'][k]]; u.style.setProperty('--n', n); u.setAttribute('aria-label', `${n} of 10`); });
  };
  const paint = () => [...rackEl.children].forEach((b, i) => {
    const c = art(ids[i]), ctx = b.firstChild.getContext('2d');
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.translate(W / 2, H - 4 - (LENGTH + room(c)) * S); ctx.rotate(Math.PI / 2); // tip up, the end on the shelf
    const g = G(ctx, c, S, K, 1.3, 0, Math.PI / 2);
    c.under?.(g); ctx.save(); g.body(); ctx.clip(); c.paint(g); ctx.restore(); c.over?.(g);
  });
  ids.forEach((id, i) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const q = CUES[id]; b.type = 'button'; b.setAttribute('aria-label', `${q.name}: ${q.trick || 'no trick'}. Power ${q.power}, spin ${q.spin}, aim ${q.aim} of 10`); cv.width = W * D; cv.height = H * D;
    // the drawings ask for text as (str, x, y, px), centred: the app's canvas does that, a browser's wants a font
    ctx.fillText = (str, x, y, px) => { ctx.font = `800 ${px}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; CanvasRenderingContext2D.prototype.fillText.call(ctx, str, x, y); };
    b.append(cv); b.onfocus = b.onclick = () => pick(i); b.onpointerenter = () => { if (performance.now() - keyAt > 500) { rackEl.classList.remove('keyed'); pick(i); } }; // a pointer at rest over the rack does not take the pick back from the keys
    rackEl.append(b);
  });
  document.fonts.ready.then(paint); // the numbers on three cues need the font
  // A finger slid along the rack picks the cue under it (pointerenter does not fire for a touch that moves); a finger
  // that moves up or down is scrolling the page, and picks nothing.
  rackEl.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; rackEl.classList.remove('keyed'); });
  rackEl.addEventListener('pointermove', e => {
    if (performance.now() - keyAt < 500 || (e.pointerType === 'touch' && from && Math.abs(e.clientY - from[1]) > Math.abs(e.clientX - from[0]))) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('button'); if (el?.parentElement === rackEl) { rackEl.classList.remove('keyed'); pick([...rackEl.children].indexOf(el)); }
  });
  rackEl.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const row = rackEl.children[13].offsetTop > rackEl.children[0].offsetTop ? (at < 13 ? Math.min(13, ids.length - 1 - at) : -13) : 0, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: row, ArrowUp: row, Home: -at, End: ids.length - 1 - at }[e.key]; // on a phone the rack is two shelves
    if (d || e.key === 'Home' || e.key === 'End') { e.preventDefault(); keyAt = performance.now(); rackEl.classList.add('keyed'); const i = (at + d + ids.length) % ids.length; pick(i); rackEl.children[i].focus(); }
  });
  pick(ids.indexOf('hindsight'));
}

// ---- The roadmap: a nine-ball run-out (roadmap.mjs). The balls of the first steps are down already. When the list
// under the table comes into view the cue pots the balls of the last steps that are done, and each lands in its row;
// then the cue comes to the ball of the step in hand (ringed in gold from the start) and waits. A row of the list
// rings its ball on the table, or the pocket it went down. ----
{
  const table = makeTable($('road'), $('road-felt'), 22, 0.75), v = { B: [], ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], look: null, cue: null };
  const list = $('steps'), again = $('again'), say = $('road-say'), here = Math.min(NOW, 8);
  let k = 0, state = 'wait', t = 0, swing, pace = 1, acc = 0, sc, sel = here;
  // The done steps fold into one row, their balls side by side; it opens to show each. The step in hand and the ones after show their plans.
  const fold = document.createElement('button'), built = list.appendChild(document.createElement('li'));
  fold.type = 'button'; fold.className = 'fold slab'; fold.setAttribute('aria-expanded', 'false'); fold.setAttribute('aria-label', `Built, ${NOW} done: ${STEPS.slice(0, NOW).join(', ')}`);
  fold.innerHTML = `<span class="tray" aria-hidden="true">${STEPS.slice(0, NOW).map((_, i) => `<i class="ball b${i + 1}"><i>${i + 1}</i></i>`).join('')}</span><b>Built</b><span>${NOW} done</span>`;
  built.append(fold); built.hidden = !NOW;
  const chips = [...fold.querySelectorAll('.tray > .ball')];
  const rows = STEPS.map((name, i) => {
    const ahead = i > NOW, b = document.createElement(ahead ? 'div' : 'button'), li = list.appendChild(document.createElement('li')); // a plan ahead is a heading, not a key: its ball waits on a table off the screen
    b.className = i < NOW ? 'done' : i === NOW ? 'now' : 'later';
    if (!ahead) { b.type = 'button'; b.tabIndex = i === here ? 0 : -1; }
    if (i === NOW) b.setAttribute('aria-current', 'step');
    b.innerHTML = `<i class="ball b${i + 1}" aria-hidden="true"><i>${i + 1}</i></i>${ahead ? `<h3>${name}</h3>` : `<b>${name}</b>`}<span>${when(i)}</span>`;
    if (!ahead) b.onclick = () => { start(); choose(i); say.textContent = `The ${i + 1} is ${down(i) ? 'down' : i < NOW ? 'about to drop' : 'on the table'}.`; }; // a tap on a row also starts a film that is still waiting // for a screen reader: the page shows it as a ring on the table
    li.append(b); li.hidden = i < NOW; if (i > NOW) li.className = `slab ahead c${i + 1}`; // the plans ahead: a block each, in its ball's colour
    if (PLANS[i]) { const u = li.appendChild(document.createElement('ul')); u.className = 'plan'; for (const t of PLANS[i]) u.appendChild(document.createElement('li')).textContent = t; }
    return b;
  });
  { const p = list.appendChild(document.createElement('li')); p.className = 'slab ahead also'; p.innerHTML = '<h3>Also planned</h3>';
    for (const [h, lines] of ALSO) { p.appendChild(document.createElement('h4')).textContent = h; const u = p.appendChild(document.createElement('ul')); u.className = 'plan'; for (const t of lines) u.appendChild(document.createElement('li')).textContent = t; } }
  fold.onclick = () => {
    const open = fold.getAttribute('aria-expanded') !== 'true';
    fold.setAttribute('aria-expanded', open); say.textContent = ''; rows.forEach((b, i) => { if (i < NOW) b.parentElement.hidden = !open; });
    if (!open && sel < NOW) choose(here); // the lit row folds away: light the step in hand
  };
  const down = i => !v.B[i + 1].on;
  function choose(i = sel) { // row i is lit; its ball is ringed on the table, or the pocket it went down
    sel = i;
    rows.forEach((b, j) => { if (j > NOW) return; b.setAttribute('aria-pressed', j === i); b.tabIndex = j === i ? 0 : -1; b.classList.toggle('in', down(j)); }); // one stop for the Tab key: the arrows move in the list
    chips.forEach((c, j) => c.classList.toggle('in', down(j) || state === 'wait')); // while the film waits the tray is full: its balls drop in when it runs // a ball potted in the film drops into the folded row too
    v.mark = down(i) || i === NOW ? null : i + 1; v.ring = down(i) ? PLAN[i][0] : null;
    if (sc) sc.dirty = true;
  }
  list.addEventListener('keydown', e => { // the arrows move among the fold and the rows that show
    const keys = [fold, ...rows.filter((b, j) => j <= NOW && !b.parentElement.hidden)], i = keys.indexOf(document.activeElement);
    const j = i < 0 || e.altKey || e.ctrlKey || e.metaKey ? null : { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: keys.length - 1 }[e.key], r = keys[j];
    if (j == null) return; e.preventDefault(); // a key past either end does nothing, not scroll the page
    if (r) { r.focus(); if (r !== fold) choose(rows.indexOf(r)); }
  }); // no line for the screen reader here: the focus reads the row
  // A scratch cannot happen (test/roadmap.test.mjs runs every shot). If it did, the cue ball goes back where it began.
  const mend = () => { if (!v.B[0].on) Object.assign(v.B[0], ball(...SPOTS[0])); };
  function aim() { // the cue comes to the next ball; at NOW it stays there
    if (k > 8) { v.cue = null; state = 'hold'; again.hidden = calm; return choose(); } // all nine are down
    const shot = shotFor(v.B, k), c = v.B[0];
    const jack = c.y - Math.sin(shot.ang) * 0.8 > P.W + 0.15; // the butt would leave the table at the top, under the heading: the cue is raised over the rail, as a player does
    v.cue = { x: c.x, y: c.y, ang: shot.ang, elev: jack ? 0.8 : 0, back: 0.03, a: 0 }; state = k < NOW ? 'aim' : 'hold'; t = 0; choose();
    if (k < NOW) swing = stroke(v, table, shot, PLAN[k][1], () => { strike(v.B[0], shot); state = 'run'; pace = 1; });
    else again.hidden = calm; // the film is over: it can be played again
  }
  function set(film) { // film = the last FILM shots are still to play; without it, the table as it is when they are over
    v.B = SPOTS.map(q => ball(...q)); v.look = newLook(v.B); v.puff = null; v.gold = NOW < 9 ? NOW + 1 : null; again.hidden = true;
    for (k = 0; k < (film ? Math.max(0, NOW - FILM) : NOW); k++) { strike(v.B[0], shotFor(v.B, k)); while (advance(v.B, v.look, 34, true)); v.B[k + 1].on = false; mend(); }
    v.look.fx.length = 0; aim();
    if (film) state = 'wait'; else if (v.cue) { v.cue.a = 1; v.cue.back = 0.04; t = 1e6; }
  }
  set(!calm);
  // the table into view: the whole stand when it fits the screen, else the table
  const show = () => (list.parentElement.offsetHeight > innerHeight ? table.felt : list.parentElement).scrollIntoView({ block: 'nearest' });
  const replay = () => { sel = here; say.textContent = ''; if (document.activeElement === again) rows[sel].focus({ preventScroll: true }); set(true); state = 'aim'; }; // the key hides: the focus must not fall off the page
  again.onclick = () => { show(); replay(); };
  table.felt.onclick = () => { if (!again.hidden) replay(); }; // a tap on the table plays it again too, where it is
  // The film starts when the table and the row of the step in hand are in view together, so every ball lands in a row
  // the visitor can see; on a screen too short for both, when the whole table is in view.
  const start = () => { if (state === 'wait') { state = 'aim'; choose(); } }, first = rows[here];
  const seen = () => { if (state !== 'wait') return; const c = table.felt.getBoundingClientRect(), r = first.getBoundingClientRect(); if (inView(c.top, c.bottom, r.bottom, r.height, innerHeight)) start(); };
  addEventListener('scroll', seen, { passive: true }); addEventListener('resize', seen); seen();
  list.addEventListener('focusin', e => { if (state === 'wait' && e.target !== fold && e.target.matches(':focus-visible')) { show(); start(); } }); // a keyboard user Tabs to the rows: show them the film
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && /aim|run|rest/.test(state)) set(replays(k, !v.B[k + 1]?.on)); }).observe(table.felt); // scrolled away mid-film
  sc = scene(table, (ms, me) => {
    t += ms;
    if (state === 'wait' || (state === 'hold' && t > 4500)) { if (me.dirty) { table.draw(v); me.dirty = false; } return; }
    if (state === 'aim') { // the cue comes in and draws back, then the stroke
      v.cue.a = Math.min(1, t / 140);
      const IN = k === NOW - FILM ? 900 : 400; // the first shot: the cue settles in a while before the stroke
      if (t < IN) v.cue.back = 0.03 + 0.1 * PLAN[k][1] * (1 - (1 - Math.min(1, t / (IN - 60))) ** 3); else swing(ms);
    } else if (state === 'run') {
      swing(ms);
      // Once the ball is down the film runs faster, so the cue ball's slow roll to its place does not hold the next shot up.
      pace += ((v.B[k + 1].on ? Math.max(1.15, 0.75 / PLAN[k][1]) : 2.5) - pace) * Math.min(1, ms / 200); // a soft shot would hold the film up
      acc += ms * pace; const n = Math.floor(acc); acc -= n;
      const was = v.B[k + 1].on, moving = advance(v.B, v.look, n, true);
      if (was && !v.B[k + 1].on) { choose(); if (sel === k && say.textContent) say.textContent = `The ${k + 1} is down.`; }
      if (!moving) { if (v.B.some((b, i) => b.on !== (!i || i > k + 1))) set(false); else { k++; state = 'rest'; t = 0; } } // a shot that went wrong (it cannot) ends the film
    } else if (state === 'rest') { advance(v.B, v.look, ms, false); if (t > 350) aim(); }
    else if (v.cue) { advance(v.B, v.look, ms, false); v.cue.a = Math.min(1, t / 300); v.cue.back = 0.04 + 0.022 * Math.sin(t / 600) * Math.max(0, 1 - t / 4000); } // hold: the cue feathers at the ball, then is still
    table.draw(v);
  });
}

// ---- The waitlist forms ----
{
  const forms = document.querySelectorAll('form.join'), q = new URLSearchParams(location.search);
  let ref = pageRef(q.get('ref') || q.get('utm_source') || '');
  try { ref = firstRef(sessionStorage.getItem('ref') || '', ref); if (ref) sessionStorage.setItem('ref', ref); } catch {} // storage blocked: this page's ref only
  // Site events: pid is this page load's id, in memory only. Sent every 30 s and when the page is hidden (or left);
  // keepalive lets the post finish after the page goes, and its status says whether the events can leave the queue.
  const pid = crypto.randomUUID?.() || '', track = tracker((url, body) => fetch(url, { method: 'POST', body, keepalive: true }).then(r => r.ok), pid, ref);
  setInterval(track.flush, 30000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') track.flush(); });
  const reached = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { track.add('section_view', e.target.dataset.section); reached.unobserve(e.target); } }, { threshold: 0.25 });
  for (const s of document.querySelectorAll('[data-section]')) reached.observe(s);
  let deep = 0; // scroll depth, each quarter once
  addEventListener('scroll', () => { const at = Math.min(100, 25 * Math.floor(4 * (scrollY + innerHeight) / document.documentElement.scrollHeight)); while (deep < at) track.add('scroll_depth', String(deep += 25)); }, { passive: true });
  for (const a of document.querySelectorAll('a[href="/play/"]')) a.addEventListener('click', () => track.add('cta', 'play'));
  for (const a of document.querySelectorAll('a.store:not(.gp)')) a.addEventListener('click', () => track.add('cta', 'ios'));
  for (const a of document.querySelectorAll('a.buy')) a.addEventListener('click', () => track.add('cta', 'buy'));
  document.getElementById('shoot')?.addEventListener('click', () => track.add('demo', 'shoot'));
  // Joined: the form gives way to what comes next. email = the address just joined (none on a return visit): only then is
  // the phone asked, sent as a second join with the same email, which only sets platform.
  const done = (keep, email) => {
    for (const f of forms) {
      f.classList.add('sent'); f.querySelector('.done').hidden = false;
      const phone = f.querySelector('.phone'); phone.hidden = !email;
      if (email) for (const b of phone.querySelectorAll('button')) b.onclick = () => pick(b.value, email);
    }
    if (keep) try { localStorage.setItem('joined', '1'); } catch {}
  };
  const pick = (platform, email) => {
    for (const b of document.querySelectorAll('.phone button')) b.setAttribute('aria-pressed', b.value === platform);
    send(JSON.stringify({ email, platform, ref })); // best effort: a lost pick costs nothing but the pick
  };
  const share = sharer(navigator, `${location.origin}/?ref=share`);
  for (const b of document.querySelectorAll('.done .share')) if (share) { b.hidden = false; b.onclick = () => { track.add('cta', 'share'); share(b.firstChild); }; } else b.remove();
  let was = q.has('joined'); try { was ||= localStorage.getItem('joined'); } catch {}
  if (was) done(false);
  else if (q.has('error')) forms[0].querySelector('.note').textContent = say(q.get('error')); // back from a plain form post that failed
  for (const f of forms) {
    const note = f.querySelector('.note'), email = f.elements.email, btn = f.querySelector('button');
    f.elements.ref.value = ref; f.elements.pid.value = pid;
    const bad = text => { note.textContent = text; email.setAttribute('aria-invalid', 'true'); email.focus(); };
    f.addEventListener('focusin', () => track.add('cta', 'join_focus'), { once: true });
    email.addEventListener('input', () => { note.textContent = ''; email.removeAttribute('aria-invalid'); });
    f.addEventListener('submit', async e => {
      e.preventDefault(); track.add('cta', 'join');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) return bad(email.value.trim() ? say(400) : 'Type your email to join.');
      await busy(btn, btn.firstChild, async () => {
        const box = f.querySelector('.cf-turnstile');
        if (window.turnstile) await token(() => turnstile.getResponse(box)); // no script (blocked): send at once
        const r = await send(JSON.stringify(Object.fromEntries(new FormData(f))));
        if (r && await joined(r)) { done(true, email.value.trim()); f.querySelector('.got').focus({ preventScroll: true }); } // the key that had the focus is gone: a screen reader reads You are on the list
        else if (r?.status === 400) bad(say(400)); else note.textContent = say(r?.status);
        try { turnstile.reset(box); } catch {} // a token works once
      }).catch(() => { note.textContent = say(); });
    });
  }
}

// /play's Skia (3.25 MB gzipped), fetched when the page is idle so the free match opens without the wait. Its cache
// header (_headers: max-age=0, must-revalidate) makes /play ask again, and an unchanged file comes back as a 304.
// Not on iPhone or iPad (Safari ignores rel=prefetch, and the App Store leads there), with data saver on, or on a connection slower than 4g.
const c = navigator.connection; if (document.documentElement.dataset.os !== 'ios' && !c?.saveData && (c?.effectiveType ?? '4g') === '4g') addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: '/play/canvaskit.wasm' }))));
