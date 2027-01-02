// The case reveal and its claim (the design's playReveal), a scene of its own over the whole screen. The case falls onto a
// felt seat, opens (Soft: the zip pull runs along the zip; Hard and Tour: three swings, the latches fold away), its lid
// folds back about the hinge, and the drops rise out of its mouth into a row of slots, 80 ms apart, lowest tier first;
// an Epic or better comes last and waits 300 ms; a new cue is lifted to 1.3x over the case and held. Claim is on screen
// from frame 0 at 35% and lights (live) 120 ms after the last landing. Pressed, Coins and Diamonds fly to the wallet
// chips, which count up from wallet (the balances before the claim); onDone at the end of that run (600 ms). A tap that is
// not on Claim skips to the end state (Claim lights 90 ms after it); a tap during the claim ends it. Times: timeline.ts.
// Only the gallery uses it today.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, type SharedValue, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import type { CaseId, Drop } from '../../progress/loot';
import { C, CLOTHS, CREAM, FONT, RARITY } from '../../theme';
import { useFrame } from '../shell';
import { Chip, Slab, Txt } from '../slab';
import { DropTile } from './DropTile';
import { caseLayer, type CaseLayer, Mark } from './icons';
import { CASE, CASES } from './marks';
import { bump, buzz, Dust, eo, EZ, held, jump, keys, mix, Num, pressY, run, seg, useBeats, useClock, useReached } from './play';
import { fmt } from '../count';
import { claim, CUE, DIM, LIFT, relight, reveal, SKIP_GUARD } from './timeline';

const CW = 240, K = CW / CASE.w, CH = CASE.h * K, ZOOM = 1.3; // the case box; a new cue is laid out at 1.3x, so it is crisp when big
const rank = (d: Drop) => (d.kind === 'cue' ? 9 : d.rarity ?? -1); // the deal order: lowest tier first, a new cue last
const fly = (d: Drop) => d.kind === 'coins' || d.kind === 'diamonds';
const chipW = (n: number, min: number) => Math.max(min, 8 * fmt(n).length); // a wallet count's fixed width: about 8 pt a figure at 13 pt

export function ChestOpen({ case: id, name = CASES[id].name, drops, wallet, onDone }: { case: CaseId; name?: string; drops: Drop[]; wallet: { coins: number; diamonds: number }; onDone: () => void }) {
  const { width: W, height: H, land, pad } = useFrame(), calm = useReducedMotion();
  const [{ order, p, cp }] = useState(() => {
    const order = [...drops].sort((a, b) => rank(a) - rank(b));
    return { order, p: reveal({ id, tiers: order.map(d => ({ rarity: d.rarity ?? -1, cue: d.kind === 'cue' })), reduced: calm }), cp: claim({ fly: order.map(fly), reduced: calm }) };
  });
  // The stage, from its size: the 852 and 742 pt landscape phones as the design lays them out (the scene at the middle of
  // a taller one); portrait centres the same scene, the tiles over the case, at 68 when more than 3, 5 a row at most.
  const n = order.length, mid = W / 2, M = land ? (W >= 852 ? 76 : 51) : 16, small = !land && n > 3, tw = small ? 68 : 96, th = small ? 80 : 119, gap = small ? 6 : 10;
  const per = Math.max(1, land ? n : Math.min(n, 5, Math.floor((W - 2 * M + gap) / (tw + gap)))), lines = Math.ceil(n / per), tilesH = Math.max(0, lines * th + (lines - 1) * 10); // portrait: as many a row as fit
  const ty = land ? 56 + Math.max(0, (H - 393) / 2) : (H - tilesH - 1 - CH) / 2, cy = land ? ty + 120 : ty + tilesH + 1, top = land ? 0 : pad.top;
  const slots = order.map((_, i) => { const row = Math.floor(i / per), inRow = row === lines - 1 ? n - row * per : per;
    return { x: mid - (inRow * tw + (inRow - 1) * gap) / 2 + (i % per) * (tw + gap), y: ty + row * (th + 10) }; });
  const mouth = { x: mid, y: cy + 49 * K }, lift = { x: mid, y: cy + 34 * K };
  // the wallet, up right: each count's width is fixed, so its mark's centre is known (Chip: 9 pt padding, 5 pt gap)
  const sum = (k: Drop['kind']) => order.reduce((s, d) => s + (d.kind === k ? d.n : 0), 0);
  const cw = chipW(wallet.coins + sum('coins'), 46), dw = chipW(wallet.diamonds + sum('diamonds'), 18), dChip = 9 + 15 + 5 + dw + 9, wy = top + 12 + 13;
  const icon = { coins: { x: W - M - dChip - 8 - 9 - cw - 5 - 7, y: wy }, diamonds: { x: W - M - 9 - dw - 5 - 7.5, y: wy } };

  const t = useClock(Math.max(p.end, p.lit + p.light)), c = useSharedValue(0), skipped = useSharedValue(false), litAt = useSharedValue<number>(p.lit), from = useSharedValue(-1); // from = how lit Claim was when pressed; -1 = not yet
  const live = useReached(t, litAt), [claimed, setClaimed] = useState(false), pressed = useRef(false);
  useBeats(t, skipped, p.beats);
  useAnimatedReaction(() => c.get() >= cp.end, (now, prev) => { if (now && !prev) scheduleOnRN(onDone); });
  const end = p.end, light = p.light, beats = p.beats;
  const claimOp = (x: number) => { 'worklet'; return 0.35 + 0.65 * seg(x, litAt.get(), light, EZ.out); };
  const tap = () => { const h = held(); scheduleOnUI(() => {
    'worklet';
    if (from.get() >= 0) { if (c.get() >= SKIP_GUARD) { cancelAnimation(c); c.set(run(cp.end, 0)); } return; } // claimed: a tap ends the claim, from 90 ms after the press
    const s = t.get(), at = litAt.get();
    if (skipped.get() || s >= at + light) return;
    const J = Math.max(end, s), success = beats.some(b => b.kind === 'success' && b.at > s); // the skip's own Success
    const next = s < at ? J + relight(h, success) : J - (s - at); // Claim lights 90 ms after the tap, clear of the last haptic, or goes on lighting
    skipped.set(true); litAt.set(next); jump(t, J, Math.max(J, next + light));
  }); };
  const press = () => {
    if (pressed.current) return; // a second press before the render
    pressed.current = true; setClaimed(true); buzz('light');
    scheduleOnUI(() => {
      'worklet';
      if (from.get() >= 0) return;
      const lit = claimOp(t.get()), E = Math.max(end, litAt.get() + light);
      skipped.set(true); jump(t, E, E); // every move of the reveal that still runs (a best drop's dust) ends first
      from.set(lit); c.set(run(cp.end, cp.end)); // Claim fades from where it was lit
    });
  };
  const out = (x: number) => { 'worklet'; return 1 - seg(x, cp.out.at, cp.out.d, EZ.out); }; // what fades where it lies
  const caseSt = useAnimatedStyle(() => ({ opacity: seg(t.get(), 0, calm ? 1 : p.land.show) * out(c.get()), transform: [{ translateY: calm ? 0 : mix(seg(t.get(), 0, p.land.d, EZ.fall), -22, 0) }] }));
  const seatSt = useAnimatedStyle(() => ({ opacity: out(c.get()) }));
  const seatFace = useAnimatedStyle(() => ({ transform: [{ translateY: calm ? 0 : pressY(t.get(), p.land.d, 2) }] }));
  const shake = p.shake, box = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake && !calm ? keys((t.get() - shake.at) / shake.d, [0, 0.17, 0.5, 0.83, 1], [0, -2.4, 2.4, -1.4, 0], [EZ.inout, EZ.inout, EZ.inout, EZ.inout]) : 0}deg` }] }));
  const claimSt = useAnimatedStyle(() => ({ opacity: from.get() >= 0 ? from.get() * out(c.get()) : claimOp(t.get()) }));
  const wallets = (['coins', 'diamonds'] as const).map(k => {
    const got = order.map((d, i) => d.kind === k ? { n: d.n, at: cp.tiles[i].arrive } : null).filter(x => x !== null), base = wallet[k], d = cp.count;
    return { k, got, text: (x: number) => { 'worklet'; return fmt(base + got.reduce((s, g) => s + g.n * eo(seg(x, g.at, d)), 0)); } };
  });
  const hits = wallets.map(w => w.got.map(g => g.at)); // each chip bumps as a tile arrives
  const coinsBump = useAnimatedStyle(() => ({ transform: [{ scale: calm ? 1 : bump(c.get(), hits[0], 1.12, cp.bump) }] }));
  const diamondsBump = useAnimatedStyle(() => ({ transform: [{ scale: calm ? 1 : bump(c.get(), hits[1], 1.12, cp.bump) }] }));
  const best = p.tiles.find(x => x.best);
  return (
    <View style={[StyleSheet.absoluteFill, styles.stage]} onStartShouldSetResponder={() => true} onResponderRelease={tap} accessibilityViewIsModal>
      <Txt accessibilityRole="header" style={[styles.title, { left: M, top: top + 14 }]}>{name}</Txt>
      <View style={[styles.wallet, { right: M, top: top + 12 }]}>
        {wallets.map((w, i) => <Chip key={w.k} name={`${fmt(wallet[w.k] + (claimed ? w.got.reduce((s, g) => s + g.n, 0) : 0))} ${w.k}`}><Animated.View style={[{ width: i ? 15 : 14 }, i ? diamondsBump : coinsBump]}><Mark id={i ? 'diamond' : 'coin'} size={i ? 15 : 14} /></Animated.View>
          <Num t={c} text={w.text} style={[styles.count, { width: i ? dw : cw }]} /></Chip>)}{/* the mark bumps; the number does not scale while it counts */}
      </View>
      <Animated.View style={[styles.seat, { left: mid - 140, top: cy + 28 }, seatSt]}>
        <Slab paint={[CLOTHS[0].felt, C.frame]} lip={6} radius={6} style={{ flex: 1 }} move={seatFace} />
      </Animated.View>
      <Animated.View style={[styles.box, { left: mid - CW / 2, top: cy }, caseSt]}>
        <Animated.View style={[StyleSheet.absoluteFill, box]}>
          {(['inside', 'base', 'lid', 'latch0', 'latch1'] as const).map(l => <Layer key={l} id={id} layer={l} t={t} p={p} calm={calm} />)}
        </Animated.View>
      </Animated.View>
      {order.map((d, i) => <Tile key={i} d={d} i={i} t={t} c={c} p={p} cp={cp} calm={calm} slot={slots[i]} tw={tw} th={th} small={small}
        mouth={mouth} lift={lift} to={d.kind === 'coins' || d.kind === 'diamonds' ? icon[d.kind] : null} />)}
      {!calm && id === 'tour' && <Dust t={t} at={p.impact} n={9} far={18} color={CREAM[0]} dir={-1} style={{ left: mid - CW / 2 + 20, width: CW - 40, top: cy + 16 * K }} />}
      {!calm && best && (() => { const i = p.tiles.indexOf(best), s = slots[i], cue = best.cue;
        return <Dust t={t} at={best.hit} n={cue ? 11 : 7} far={cue ? 22 : 14} color={RARITY[order[i].rarity ?? 0].face} style={{ left: s.x + 6, width: tw - 12, top: s.y + th - 1 }} />; })()}
      <Animated.View style={[styles.claim, land ? { right: M, bottom: 21 } : { left: mid - 80, bottom: Math.max(21, pad.bottom + 8) }, claimSt]} pointerEvents={live && !claimed ? 'auto' : 'none'}>
        <Slab paint={CREAM} onPress={press} accessibilityLabel="Claim" accessibilityState={{ disabled: !live || claimed }} style={{ flex: 1 }} face={styles.claimFace}>
          <Txt style={styles.claimText}>Claim</Txt>
        </Slab>
      </Animated.View>
    </View>
  );
}

type Plan = ReturnType<typeof reveal>;
// One layer of the case on the whole box, all laid at the same place and moved by transforms only: the lid folds to the
// hinge (100 ms, linear) and its inside lies back from the same line (170 ms); latches fold away, the zip pull runs along
// the zip. Reduced: the shut case is seen 120 ms, then shut and open cross-fade.
function Layer({ id, layer, t, p, calm }: { id: CaseId; layer: CaseLayer; t: SharedValue<number>; p: Plan; calm: boolean }) {
  const img = caseLayer(id, layer, CW), l = p.latches[layer === 'latch1' ? 1 : 0] ?? p.latches[0], soft = id === 'soft';
  const st = useAnimatedStyle(() => {
    const x = t.get(), fade = seg(x, p.RS, p.fadeD, EZ.out);
    if (layer === 'base') return {};
    if (layer === 'inside') { const q = (x - p.inside.at) / p.inside.d;
      return calm ? { opacity: fade } : { opacity: keys(q, [0, 0.05, 1], [0, 1, 1]), transform: [{ scaleY: keys(q, [0, 0.05, 1], [0.08, 0.08, 1], [EZ.lin, EZ.out]) }] }; }
    if (layer === 'lid') { const q = (x - p.lid.at) / p.lid.d;
      return calm ? { opacity: 1 - fade } : { opacity: keys(q, [0, 0.95, 1], [1, 1, 0]), transform: [{ scaleY: keys(q, [0, 0.95, 1], [1, 0.08, 0.08]) }] }; }
    if (calm) return { opacity: 1 - fade };
    return { opacity: 1 - seg(x, l.gone, l.fade), transform: [soft ? { translateX: -58 * K * seg(x, l.at, l.d, EZ.inout) } : { scaleY: mix(seg(x, l.at, l.d, EZ.out), 1, 0.1) }] };
  });
  if (!img) return null;
  const y = layer === 'inside' ? CASE.inside : layer === 'lid' ? CASE.lid : CASE.latch; // the line each turns about
  return <Animated.Image source={{ uri: img.uri }} style={[styles.layer, { width: img.width, height: img.height, transformOrigin: `50% ${(100 * y) / CASE.h}%` }, st]} />;
}

// A drop: lifted out of the case's mouth (scale .5) to 14 pt over its slot in one rise (it shows in the first 60 ms),
// dropped onto it, pressed. A new cue: one rise to 1.3x over the case, held, glided over its slot, dropped. While a new
// cue is shown the others dim. Claimed: Coins and Diamonds fly to their chip (to), the rest fade where they lie.
function Tile({ d, i, t, c, p, cp, calm, slot, tw, th, small, mouth, lift, to }: { d: Drop; i: number; t: SharedValue<number>; c: SharedValue<number>; p: Plan; cp: ReturnType<typeof claim>;
  calm: boolean; slot: { x: number; y: number }; tw: number; th: number; small: boolean; mouth: { x: number; y: number }; lift: { x: number; y: number }; to: { x: number; y: number } | null }) {
  const m = p.tiles[i], z = m.cue ? ZOOM : 1, dim = p.dim && !m.cue ? p.dim : null, f = cp.tiles[i];
  const dx = mouth.x - (slot.x + tw / 2), dy = mouth.y - (slot.y + th / 2), px = lift.x - (slot.x + tw / 2), py = lift.y - (slot.y + th / 2);
  const fx = to ? to.x - (slot.x + tw / 2) : 0, fy = to ? to.y - (slot.y + th / 2) : 0, flies = !!to && !calm;
  const st = useAnimatedStyle(() => {
    const x = t.get(), cl = c.get();
    let tx = 0, ty = 0, s = 1, o = seg(x, m.at, m.show, calm ? EZ.out : EZ.lin);
    if (!calm && m.cue) { const q = (x - m.at) / CUE.end, o4 = [0, CUE.rise / CUE.end, CUE.hold / CUE.end, CUE.glide / CUE.end, 1], e4 = [EZ.rise, EZ.lin, EZ.inout, EZ.fall];
      tx = keys(q, o4, [dx, px, px, 0, 0], e4); ty = keys(q, o4, [dy, py, py, -14, 0], e4); s = keys(q, o4, [0.5, ZOOM, ZOOM, 1, 1], e4); }
    else if (!calm) { const q = (x - m.at) / (LIFT.rise + LIFT.drop), o3 = [0, LIFT.rise / (LIFT.rise + LIFT.drop), 1], e3 = [EZ.rise, EZ.fall];
      tx = keys(q, o3, [dx, 0, 0], e3); ty = keys(q, o3, [dy, -14, 0], e3); s = keys(q, o3, [0.5, 1, 1], e3); }
    if (dim && x >= dim.at) o = keys((x - dim.at) / dim.d, DIM, [1, 0.5, 0.5, 1, 1], [EZ.out, EZ.lin, EZ.out, EZ.lin]);
    if (cl > 0) {
      if (flies) { const k = seg(cl, f.at, f.d, EZ.inout); tx += fx * k; ty += fy * k; s *= mix(k, 1, 0.3); o *= 1 - seg(cl, f.gone, f.d - (f.gone - f.at)); }
      else { const k = seg(cl, f.at, f.d, EZ.out); o *= 1 - k; if (!calm) s *= mix(k, 1, 0.96); }
    }
    return { opacity: o, transform: [{ translateX: tx }, { translateY: ty }, { scale: s / z }] };
  });
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: calm ? 0 : pressY(t.get(), m.hit, 3 * z) }] }));
  return <Animated.View style={[styles.tile, { left: slot.x + (tw - tw * z) / 2, top: slot.y + (th - th * z) / 2 }, st]}>
    <DropTile drop={d} size={small ? 68 : 96} zoom={z} move={face} />
  </Animated.View>;
}

const styles = StyleSheet.create({
  stage: { backgroundColor: C.menu },
  title: { position: 'absolute', fontFamily: FONT.display, fontSize: 20, lineHeight: 24, color: C.chalk },
  wallet: { position: 'absolute', flexDirection: 'row', gap: 8 },
  count: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, height: 16, color: C.chalk, textAlign: 'right' },
  seat: { position: 'absolute', width: 280, height: 156 },
  box: { position: 'absolute', width: CW, height: CH },
  layer: { position: 'absolute', left: 0, top: 0 },
  tile: { position: 'absolute' },
  claim: { position: 'absolute', width: 160, height: 58 },
  claimFace: { alignItems: 'center', justifyContent: 'center' },
  claimText: { fontFamily: FONT.display, fontSize: 26, lineHeight: 30, color: C.ink },
});
