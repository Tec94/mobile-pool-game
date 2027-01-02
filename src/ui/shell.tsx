// The frame of every menu: a strip along the top (level, XP, coins, diamonds, or a back chip and the title), then
// the body: a Split (choices left, the Panel with the one cream button right) or a grid of Tiles. Landscape when the
// window is wider than tall; in portrait a Split's panel goes under its choices.
import * as Haptics from 'expo-haptics';
import { createContext, type ReactNode, type Ref, type RefObject, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, type HostInstance, Platform, Pressable, ScrollView, TextInput, type ScrollViewInstance, type ScrollViewProps, type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { profile, stash } from '../progress';
import { levelOf } from '../progress/profile';
import { tap } from '../sound/play';
import { C, CREAM, DARK, FONT, inkOn, type Paint } from '../theme';
import { Glyph } from './Glyph';
import { Mark } from './loot/icons';
import { BallArt, Chip, feel, Hatch, short, Slab, Txt, TYPE } from './slab';
import { panelWidth, room, stage, stripTitle } from './stage';
import { inside } from './tabs';

// The room the tabs take of the stage (./tabs.ts tabRoom, set by TabNav.tsx), in its points. Screens inside size from the rest.
export const Chrome = createContext({ left: 0, right: 0, bottom: 0 });
// Landscape or not, the side gutter (the safe area plus 12, at least 16), and the stage: the size the menus lay out for.
// On a big web window the stage is an 852 x 430 (portrait 430 x 844) phone's room scaled up to fill it (./stage.ts); width,
// height and pad are the stage's, in its points. The /play page also zooms itself (demo/zoom.ts): the two stack.
// Inside the tabs the stage is what they leave (Chrome), with no safe area on the sides they take (./tabs.ts inside).
// shortcut: native is always scale 1 (a transform blurs iOS text); tablets need real layout work when iPad ships.
export function useFrame() {
  const win = useWindowDimensions(), inset = useSafeAreaInsets(), all = stage(win.width, win.height, Platform.OS === 'web'), { scale } = all;
  const { pad, width, height } = inside({ top: inset.top / scale, bottom: inset.bottom / scale, left: inset.left / scale, right: inset.right / scale }, all.width, all.height, useContext(Chrome));
  return { land: win.width > win.height, side: Math.max(16, Math.max(pad.left, pad.right) + 12), pad, width, height, scale, fs: Math.min(1.3, win.fontScale) }; // fs = the system text size, capped at 1.3 as every label is
}

// A menu: the strip on top, then the body. back = a back chip named title; settings = the settings chip; shop = where the coins and diamonds lead (none: plain facts); extra = a fact after the title.
// On the web it is drawn on the stage, scaled from the top left to cover the window; at scale 1 too, so a resize across
// 852 x 430 does not remount the screen and lose its scroll and focus.
export function Shell({ title, back, settings, shop, extra, children }: { title?: string; back?: () => void; settings?: () => void; shop?: () => void; extra?: ReactNode; children: ReactNode }) {
  const { pad, width, height, scale } = useFrame(), leave = useRef(back); leave.current = back;
  useEffect(() => { // Android back is the back chip: one step, wherever the screen is
    if (!back || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { leave.current?.(); return true; });
    return () => sub.remove();
  }, [!back]);
  const menu = (
    <View style={[styles.shell, { paddingTop: pad.top }]}>
      <Strip title={title} back={back} settings={settings} shop={shop} extra={extra} />
      {children}
    </View>
  );
  return Platform.OS !== 'web' ? menu : <View style={styles.shell}><View style={{ width, height, transform: [{ scale }], transformOrigin: 'top left' }}>{menu}</View></View>;
}

// A line said for 2.5 s over the strip (in portrait, under its first row), where it moves nothing and takes no tap: the part to draw last in a Shell, and
// what says a line. A new line, or the same one again, starts the time again. first = a line to say as the screen opens.
export function useToast(first?: () => string): [ReactNode, (text: string) => void] {
  const { land, pad } = useFrame(), [said, setSaid] = useState(() => ({ text: first?.() ?? '', at: 0 }));
  useEffect(() => {
    if (!said.text) return;
    AccessibilityInfo.announceForAccessibility(said.text); // iOS does not read an alert role by itself; on the web this does nothing, and the role reads it
    const t = setTimeout(() => setSaid({ text: '', at: 0 }), 2500); return () => clearTimeout(t);
  }, [said]);
  return [!!said.text && <View key={said.at} pointerEvents="none" style={[styles.toast, { top: pad.top + (land ? 8 : 40) }]}><Txt accessibilityRole="alert" style={styles.toastText}>{said.text}</Txt></View>,
    text => setSaid({ text, at: Date.now() })];
}

// The player's place. Home: the level ball, level, XP bar, coins, diamonds, settings. Inner screens: a back chip,
// the title and an optional fact (progress), then coins and diamonds. Fresh Chalk's charges are on Setup, where they are spent.
export function Strip({ title, back, settings, shop, extra }: { title?: string; back?: () => void; settings?: () => void; shop?: () => void; extra?: ReactNode }) {
  const { land, side, width, fs } = useFrame(), p = profile(), { diamonds } = stash(), { level, into, need } = levelOf(p.xp);
  // the level beside the wallet, or, in web portrait, where the site chip takes its room, on the row under it, so
  // 4-digit coins never cut "Level" (#390)
  const one = land || Platform.OS !== 'web';
  // a narrow phone: less space in and between the chips, so the title stays whole, or the level beside the wallet
  // shortcut: at 320 pt wide the level is still cut at larger system text, and by 1 pt at text 1 from level 20 with 10,000 to 99,999 of both coins and diamonds, put it on the row under the chips when a player reports it
  const snug = !land && (back ? width < 390 : one && width < 360 * fs);
  const least = snug && shop && { minWidth: 34 }; // a one-figure count: with its slop (./slab SLOP) the key still takes a 44 pt touch
  const lv = <><BallArt n={level} size={30} label={level} /><Txt numberOfLines={1} style={[styles.level, { flexShrink: 1 }]}>{`Level ${level}`}</Txt></>;
  const xp = <>
    {/* landscape: 130 pt, less where the row is short (the web's site chip beside the tabs), so the bar gives way before the level and the XP are cut */}
    <Hatch share={need ? into / need : 1} style={[{ flex: 1 }, land && { maxWidth: 130 }]} />
    <Txt style={[styles.small, TYPE.num]}>{need ? `${into} / ${need} XP` : 'Top level'}</Txt>
  </>;
  return (
    <View style={{ paddingHorizontal: side, paddingTop: land ? 10 : 8, gap: 8 }}>
      {/* each pressable chip 3 pt down: its lip hangs under the face, so the face lines up with the title */}
      <View style={[styles.row, { minHeight: 32 }, snug && { gap: 5 }]}>
        {back ? <>
          <Chip back onPress={back} name={`Back${title ? `, ${title}` : ''}`} style={[styles.lip, { width: 30 }]}><Glyph id="back" size={14} color={C.chalk} /></Chip>
          {/* beside a fact the title stays whole and the fact gives way; alone it is cut before a chip leaves the strip */}
          <Txt numberOfLines={1} accessibilityRole="header" style={[styles.level, { flexShrink: extra ? 0 : 1 }, snug && { fontSize: stripTitle(width) }]}>{title}</Txt>
          {extra}
        </> : <>
          {/* the web game (runout.win/play) is a page of the site: its way back there */}
          {Platform.OS === 'web' && <Chip onPress={() => location.assign('/')} name="Back to runout.win" style={styles.lip}><View style={styles.mark}><Glyph id="back" size={14} color={C.chalk} /></View><Txt style={styles.chipNum}>{land && width >= 600 ? 'runout.win' : 'Site'}</Txt></Chip>}{/* under 600 pt (568x320) the short name, so "Level 12" stays whole */}
          {one && lv}
          {land && xp}
        </>}
        {/* pushed right by its margin, not a spacer, which would cost the title a second 10 pt gap */}
        <Chip onPress={shop} name={`${p.coins} coins${shop ? ', open the Shop' : ''}`} style={[shop && styles.lip, least, { marginLeft: 'auto' }]}><View style={[styles.mark, snug && styles.snugMark]}><Mark id="coin" size={14} /></View>
          <Txt style={[styles.chipNum, snug && styles.snugNum]}>{short(p.coins, !land)}</Txt></Chip>
        <Chip onPress={shop} name={`${diamonds} diamonds${shop ? ', open the Shop' : ''}`} style={[shop && styles.lip, least]}><View style={[styles.mark, snug && styles.snugMark]}><Mark id="diamond" size={14} /></View><Txt style={[styles.chipNum, snug && styles.snugNum]}>{short(diamonds, !land)}</Txt></Chip>
        {settings && <Chip onPress={settings} name="Settings" style={styles.lip}><Sliders /></Chip>}
      </View>
      {!land && !back && <View style={styles.row}>{!one && lv}{xp}</View>}
    </View>
  );
}

// Tells set the height and width, in the stage's points, of the box that takes the ref, after each render and before it is drawn (an
// onLayout comes a frame late on the web): for what sizes itself to a box whose size hangs on how the text beside it wraps.
export function useBox(set: (h: number, w: number) => void) {
  const { scale } = useFrame(), box = useRef<HostInstance>(null);
  useLayoutEffect(() => { const r = box.current?.getBoundingClientRect(); if (r) set(r.height / scale, r.width / scale); });
  return box;
}

// How many of its lesser parts a text gives up to fit its room, at most `most`: one more at each measure that comes up short, before
// paint, so the first frame is the last. sig = what the text hangs on: a new one starts from none. room and text = the refs of the two boxes.
export function useCut(sig: string, most: number) {
  const room = useRef<HostInstance>(null), text = useRef<HostInstance>(null), [fit, setFit] = useState({ sig, cut: 0 }), cut = fit.sig === sig ? fit.cut : 0;
  const hi = (r: typeof room) => r.current?.getBoundingClientRect().height ?? 0;
  useLayoutEffect(() => { const more = cut < most && hi(text) > hi(room) + 1; if (more || fit.sig !== sig) setFit({ sig, cut: cut + (more ? 1 : 0) }); });
  return { cut, room, text };
}

// The body of a screen with a panel: choices on the left (scrolling), the panel on the right. Portrait: the panel under them.
// at = the offset to open scrolled to (Infinity = the end); starts = as Scroll's, at then the end as computed (without it no contentOffset: iOS does not stop one at the end); box = the choices' box (its height, More strip and all: useBox);
// tall = in portrait the panel may take more than its 60%, the height it needs (the choices scroll in what is left).
export function Split({ children, panel, at = 0, starts, wide, box, tall }: { children: ReactNode; panel: ReactNode; at?: number; starts?: 'end'; wide?: boolean; box?: Ref<HostInstance>; tall?: boolean }) {
  const { land, side, pad } = useFrame(), w = usePanel(wide), scroll = useRef<ScrollViewInstance>(null), dragged = useRef(false), seen = useRef(land);
  if (seen.current !== land) { seen.current = land; dragged.current = false; } // a turn of the phone lays the screen out anew
  // again on each size or layout change (the More strip shrinks the box after the first try), until the player touches the screen
  const open = () => { if (!at || dragged.current) return; if (at === Infinity || starts === 'end') scroll.current?.scrollToEnd({ animated: false }); else scroll.current?.scrollTo({ y: at, animated: false }); };
  const first = useRef({ x: 0, y: at === Infinity ? 0 : at });
  useLayoutEffect(open, [land]); // before the first draw: on the web, which has no contentOffset, too
  return (
    <View onTouchStart={() => { dragged.current = true; }} style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap: 16, paddingHorizontal: side, paddingTop: 12, paddingBottom: Math.max(pad.bottom, 16) }}>
      <Scroll scrollRef={scroll} contentOffset={starts && first.current} starts={starts} boxRef={box} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled"
        onContentSizeChange={open} onLayout={open} onScrollBeginDrag={() => { dragged.current = true; }}>{children}</Scroll>
      <View style={[styles.box, land ? { width: w, justifyContent: 'center' } : { flexShrink: 1, maxHeight: tall ? '100%' : '60%' }]}>{panel}</View>
    </View>
  );
}

// A ScrollView that says when it holds more: while content lies past its far edge, that edge fades into bg and a
// small "More" slab sits in its own strip beyond it, so it never covers content. A press on the strip, or up to 12 pt
// past its far edge (never into the list), pages on. Scrolled to the end, the slab reads "Top"; scrolled at all, the
// near edge fades too. The strip stays while the content overflows, so the view never jumps. It is hidden from screen
// readers, which scroll on their own. Menus fit their screen; this is for what cannot. boxRef = the whole view
// (the strip's length too, so the strip showing cannot change it), for content that sizes itself to fit.
// starts = the caller knows the content is longer, and if it opens with more past the far edge ('more') or at its end: the
// strip stands from the first draw. Else it comes a few frames late, once measured, and narrows the view.
export function Scroll({ horizontal, style, bg = C.menu, scrollRef, boxRef, starts, onLayout, onContentSizeChange, onScroll, children, ...rest }: ScrollViewProps & { bg?: string; scrollRef?: RefObject<ScrollViewInstance | null>; boxRef?: Ref<HostInstance>; starts?: 'more' | 'end' }) {
  const own = useRef<ScrollViewInstance>(null), ref = scrollRef ?? own, m = useRef({ outer: -1, box: -1, size: -1, at: (horizontal ? rest.contentOffset?.x : rest.contentOffset?.y) ?? 0 }), [more, setMore] = useState(starts === 'more'), [over, setOver] = useState(!!starts), [top, setTop] = useState(!!starts && m.current.at > 6), [fade, setFade] = useState(18);
  // over = the content is longer than the whole view, measured outside the strip, so the strip showing cannot change it
  const check = () => { const { outer, box, size, at } = m.current; if (Math.min(outer, box, size) < 0) return; /* not all measured yet */ setOver(outer > 0 && size > outer + 1); setMore(box > 0 && size - box - at > 6); setTop(at > 6); setFade(Math.min(18, box / 3)); }; // a short box keeps two thirds clear
  const page = () => { const { box, at } = m.current, to = more ? at + box * 0.8 : 0; ref.current?.scrollTo(horizontal ? { x: to } : { y: to }); };
  return (
    <View ref={boxRef} style={[styles.box, style, horizontal && { flexDirection: 'row' }]} onLayout={e => { m.current.outer = horizontal ? e.nativeEvent.layout.width : e.nativeEvent.layout.height; check(); }}>
      <View style={styles.fill}>
        <ScrollView ref={ref} horizontal={horizontal} style={styles.fill} alwaysBounceVertical={false} scrollEventThrottle={32}
          showsHorizontalScrollIndicator={false} {...rest}
          onLayout={e => { m.current.box = horizontal ? e.nativeEvent.layout.width : e.nativeEvent.layout.height; check(); onLayout?.(e); }}
          onContentSizeChange={(w, h) => { m.current.size = horizontal ? w : h; check(); onContentSizeChange?.(w, h); }}
          onScroll={e => { m.current.at = horizontal ? e.nativeEvent.contentOffset.x : e.nativeEvent.contentOffset.y; check(); onScroll?.(e); }}>{children}</ScrollView>
        {more && <View pointerEvents="none" style={[styles.fade, horizontal ? { top: 0, bottom: 0, right: 0, width: 28, flexDirection: 'row' } : { left: 0, right: 0, bottom: 0, height: fade }]}>
          {[0.15, 0.35, 0.55, 0.75, 0.92].map(o => <View key={o} style={{ flex: 1, backgroundColor: bg, opacity: o }} />)}
        </View>}
        {over && top && <View pointerEvents="none" style={[styles.fade, horizontal ? { top: 0, bottom: 0, left: 0, width: 28, flexDirection: 'row' } : { left: 0, right: 0, top: 0, height: fade }]}>
          {[0.92, 0.75, 0.55, 0.35, 0.15].map(o => <View key={o} style={{ flex: 1, backgroundColor: bg, opacity: o }} />)}
        </View>}
      </View>
      {over && <Pressable onPress={() => { tap(); page(); }} hitSlop={horizontal ? { right: 12 } : { bottom: 12 }} aria-hidden tabIndex={-1} style={horizontal ? styles.moreSide : styles.moreFoot}>
        {({ pressed }) => <Slab paint={[C.chalk, CREAM[1]]} lip={3} radius={3} down={pressed} face={styles.more}><Txt style={styles.moreText}>{horizontal ? (more ? '›' : '‹') : more ? 'More ▾' : 'Top ▴'}</Txt></Slab>}
      </Pressable>}
    </View>
  );
}
// The panel's width (./stage.ts).
export function usePanel(wide?: boolean) { const { land, side, width, height } = useFrame(); return panelWidth(land, side, width, height, wide); }

// In landscape a space between a panel's parts: 40 pt with the parent's own gap, the first to give way when the column is
// short; in portrait none (the parent's gap only).
export function Gap({ gap }: { gap: number }) { return <View style={{ height: useFrame().land ? 40 - gap : 0, flexShrink: 100, marginTop: -gap }} />; }

// The panel: a head row, a picture (picture(w) at the panel's inner width; in portrait only with PIC pt of room, unless always),
// what else it holds (scrolls when tall), and the screen's one button at its foot. A landscape panel with a picture takes
// its content's height, a Gap above the picture and one under what follows it, centred in its column; one without fills it.
// foot = what must always show above the button (it never scrolls away). cta = the button, or keys side by side (the first narrower: Use beside Level up).
// midRef = the middle's box (the room it has), for a screen that fits its middle in it.
export const PIC = 740; // the portrait room under the safe area (./stage.ts room) where a panel shows its picture (Cues)
export function Panel({ head, picture, always, children, foot, cta, midRef }: { head: ReactNode; picture?: (w: number) => ReactNode; always?: boolean; children?: ReactNode; foot?: ReactNode; cta: Action | Action[]; midRef?: Ref<HostInstance> }) {
  const { land, height, pad } = useFrame(), w = usePanel() - 24, pic = picture && (land || always || room(height, pad.top, pad.bottom) >= PIC);
  return (
    <Slab paint={DARK} style={land && !pic ? { flex: 1, minHeight: 0 } : { flexShrink: 1, minHeight: 0 }} face={styles.panel}>
      <View style={styles.row}>{head}</View>
      {pic && <Gap gap={8} />}
      {pic && <View style={{ alignItems: 'center' }}>{picture(w)}</View>}
      {(children || !pic) && <Scroll bg={DARK[0]} boxRef={midRef} style={land && !pic ? { flex: 1 } : { flexShrink: 1 }}>{children}</Scroll>}
      {pic && <Gap gap={8} />}
      {foot}
      {Array.isArray(cta) ? <View style={styles.keys}>{cta.map((a, i) => <View key={a.label} style={{ flex: i ? 1.6 : 1 }}><Cta {...a} /></View>)}</View> : <Cta {...cta} />}
    </Slab>
  );
}

// The one cream button of a screen. off = it cannot be pressed now: a dark face, chalk at 60%.
export function Cta({ label, name, onPress, off, quiet, slim, sub, coin, small }: Action) {
  const tall = useFrame().height >= 430;
  return (
    <Slab paint={off ? DARK : CREAM} onPress={() => { if (!quiet) feel(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)); onPress(); }} disabled={off} accessibilityLabel={name ?? label}
      style={{ height: slim ? 34 : small ? 46 : tall ? 64 : 58, opacity: 1 }} face={styles.cta}>
      <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.ctaText, small && styles.smallText, slim && styles.slimText, off && { color: C.chalk, opacity: 0.6 }]}>{label}</Txt>
      {!!sub && <View style={styles.subRow}>{coin && <Mark id="coin" size={13} />}<Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.sub, small && styles.smallSub, { flexShrink: 1 }, off && { color: C.chalk, opacity: 0.6 }]}>{sub}</Txt></View>}
    </Slab>
  );
}

// A mode or a choice as one pressable slab: its title, then what it shows (children). lock = the unlock opens it: a lock
// in the top right corner (a tap opens the paywall).
export function Tile({ paint, name, title, lock, chosen, onPress, style, face, children }: { paint: Paint; name: string; title?: string; lock?: boolean; chosen?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle>; face?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Slab paint={paint} onPress={onPress} accessibilityRole="button" accessibilityLabel={lock ? `${name}, locked` : name} chosen={chosen} style={style} face={[styles.tile, face]}>
      {title && <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.tileTitle, { color: inkOn(paint) }]}>{title}</Txt>}
      {/* in the corner, in the face's padding, so the title keeps its width */}
      {lock && <View style={styles.lock}><Glyph id="lock" size={14} color={inkOn(paint)} /></View>}
      {children}
    </Slab>
  );
}

// The settings mark: three sliders.
const Sliders = () => (
  <View style={{ width: 19, height: 20, justifyContent: 'center', gap: 3 }}>
    {[3, 9, 5].map((x, i) => <View key={i} style={{ height: 2, backgroundColor: C.chalk }}><View style={[styles.knob, { left: x }]} /></View>)}
  </View>
);

// A text field. 16 px text: iOS Safari zooms the page into a smaller field. done = the screen's button, on the keyboard's
// Done or Enter; caps = upper case letters as typed (a code).
export function Field({ value, set, done, name, placeholder, max, numeric, caps }: { value: string; set: (v: string) => void; done: () => void; name: string; placeholder: string; max: number; numeric?: boolean; caps?: boolean }) {
  return <TextInput value={value} onChangeText={set} onSubmitEditing={done} maxLength={max} autoCorrect={false} autoComplete="off" spellCheck={false} keyboardType={numeric ? 'number-pad' : 'default'}
    autoCapitalize={caps ? 'characters' : undefined} returnKeyType="done" maxFontSizeMultiplier={1.3} accessibilityLabel={name} placeholder={placeholder} placeholderTextColor={C.chalk + '40'} style={styles.input} />;
}

export interface Action { label: string; name?: string; onPress: () => void; off?: boolean; quiet?: boolean; slim?: boolean; sub?: string; coin?: boolean; small?: boolean } // off = cannot be pressed now; quiet = the press gives its own haptic; slim = a state, not a call to act; sub = a small line under the label; coin = sub is a coin price: the coin mark before it; small = a 46 pt key, its label and sub a size down (the Career and the Play hero under 375 pt)
// A row of keys, chips or fields side by side, wrapping when the screen is narrow.
export const Row = ({ children, gap = 16 }: { children: ReactNode; gap?: number }) => <View style={[styles.row, styles.wrap, { columnGap: gap, rowGap: 8 }]}>{children}</View>;

const styles = StyleSheet.create({
  // 'clip' on the web: a focused card would scroll a 'hidden' overflow and lift the whole menu.
  shell: { flex: 1, backgroundColor: C.menu, overflow: Platform.OS === 'web' ? ('clip' as 'hidden') : 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexWrap: 'wrap', rowGap: 8 },
  lip: { marginTop: 3 },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '92%', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 4, backgroundColor: CREAM[0], borderBottomWidth: 3, borderBottomColor: CREAM[1] },
  toastText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, textAlign: 'center', color: C.ink },
  level: { fontFamily: FONT.display, fontSize: 20, lineHeight: 24, marginTop: 0.7, color: C.chalk }, // the title's cap band centred 0.5 to 1 pt under the back chip's face centre (the web snaps it to +0.4)
  small: { fontFamily: FONT.semi, fontSize: 12, color: C.chalk, opacity: 0.8 },
  chipNum: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, fontVariant: ['tabular-nums'] },
  mark: { marginHorizontal: -1.5 }, // a mark's box has clear room round its art: the chip keeps the width it had with the 10 and 11 pt dots
  snugMark: { marginLeft: -6.5 }, snugNum: { marginRight: -5 }, // 5 pt of the chip's 9 at each side
  knob: { position: 'absolute', top: -2, width: 4, height: 6, borderRadius: 1, backgroundColor: C.chalk },
  cta: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  ctaText: { fontFamily: FONT.display, fontSize: 28, lineHeight: 32, color: C.ink },
  slimText: { fontSize: 15, lineHeight: 18 },
  smallText: { fontSize: 22, lineHeight: 25 },
  smallSub: { fontSize: 10, lineHeight: 12 },
  sub: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, color: C.ink, opacity: 0.75, marginTop: -2 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%' },
  keys: { flexDirection: 'row', gap: 8 },
  panel: { padding: 12, gap: 8, flexShrink: 1, minHeight: 0 }, // shrinks to the slab (portrait: at most 60% of the body), so its middle scrolls rather than pushing the button off
  tile: { paddingVertical: 10, paddingHorizontal: 12 },
  box: { minHeight: 0, minWidth: 0 }, // a web flex item would not shrink below its content otherwise (native Yoga already does)
  fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, minWidth: 0 }, // fills a sized box; in an unsized one it takes its content's size
  fade: { position: 'absolute' },
  moreFoot: { height: 24, alignItems: 'center', justifyContent: 'flex-end' },
  moreSide: { width: 26, alignItems: 'flex-end', justifyContent: 'center' },
  more: { height: 18, paddingHorizontal: 8, justifyContent: 'center' }, // the face of a small chalk slab: 21 pt with its lip, in the 24 pt strip that takes the press
  moreText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, color: C.ink },
  tileTitle: { fontFamily: FONT.display, fontSize: 19, lineHeight: 21 },
  lock: { position: 'absolute', top: 6, right: 6 },
  input: { height: 44, paddingHorizontal: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 16 },
});
