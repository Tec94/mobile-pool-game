import { useLayoutEffect, useRef, useState } from 'react';
import { type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { locked } from '../../account/unlock';
import { LESSONS, short } from '../../learn/lessons';
import { C, CREAM, DARK, FONT, inkOn, MODE } from '../../theme';
import { freeTable } from '../../workshop/format';
import { STARTER } from '../../workshop/sandbox';
import { loadTables } from '../../workshop/save';
import { Glyph } from '../Glyph';
import type { LearnProps, Props, UnlockProps } from '../Menus';
import { benchOf, MiniTable, miniH, SpinDot, tableOf } from '../MiniTable';
import { Scroll, Shell, Tile, useFrame } from '../shell';
import { Txt } from '../slab';
import { bodyH, fitGrid, learnRow, overflows, spread, stretch } from '../stage';

const N = LESSONS.length + 1; // the lessons' tiles, and the Workshop's after them

// Every lesson is open from the start: a tap starts it. Each tile draws its table, the pocket, the ring and where to hit
// the cue ball. Purple = passed, cream = the next one, dark = not yet; a lock in place of the cue ball = the unlock opens
// it (a tap opens the paywall). Landscape: the largest tiles that fit the screen, rows top-anchored, else two rows that
// run off the right edge. The last tile opens the Workshop, with the first table saved on this phone: no lesson, so the pips and the count leave it out.
export function Learn({ go, done, learn, full }: Pick<Props, 'go'> & LearnProps & Pick<UnlockProps, 'full'>) {
  const { land, side, pad, width, height, fs } = useFrame(), next = LESSONS.findIndex(l => !done.includes(l.id)), scroll = useRef<ScrollViewInstance>(null);
  // Landscape: the grid with the largest tiles at least 84 pt wide that fits the room (a tile: padding, table, name on two
  // lines, lip); in two rows the tiles take its spare height to 160 pt, then the rest spreads above, between and under them
  // (../stage spread), in more rows the tiles take a quarter more and the row gaps 20 pt at most; else 150 pt tiles in two
  // rows that scroll. Portrait: three across.
  // shortcut: a tile's height is estimated from the web's line heights, not measured; if a native line height differs, the fitted
  // grid can overflow its room and show a More key: measure one tile with onLayout then
  const room = bodyH(land, height, pad.top, pad.bottom) - (land ? 12 : 0), th = (t: number) => 16 + miniH(t - 16) + 7 + (t < 130 ? 33 : 37) * fs + 5;
  const g = land ? fitGrid(N, width - 2 * side, room, 8, 13, th, 84) : null, W = g ? g.w : 150;
  const wide = width >= 500; // a portrait stage this wide has room for the progress in the strip, and the rows need its line
  // portrait: the grid that fits under the strip (and the progress line, 30 pt with its gap, on a narrow stage, where the
  // tiles keep their three-across width: smaller ones crowd the name), else three across that scroll
  const top = 12 + (wide ? 0 : 30), gp = !land ? fitGrid(N, width - 2 * side, room - top, 8, 13, th, wide ? 84 : (width - 2 * side - 16) / 3 - 0.01) : null;
  const rowH = Math.min(200, (room - 13) / 2), tw = land ? W : gp ? gp.w : (width - 2 * side - 16) / 3, fit = g ?? gp, rows = fit && (g?.rows === 2 ? spread(room, 2, th(tw), 13, 160) : { ...stretch(g ? room : room - top, fit.rows, th(tw), 13, 160), top: 0 });
  const [bench] = useState(() => benchOf(loadTables()[0]?.t ?? freeTable(STARTER))), size = { width: tw, height: rows ? rows.th : land ? rowH : undefined };
  const roomy = !!size.height && size.height >= th(tw) + 20; // the cue ball sits under the name's two lines, so the name takes the full width: narrower, "Follow" breaks inside the word
  const tile = (i: number) => {
    if (i === LESSONS.length) return (
      <Tile key="workshop" paint={DARK} name="Workshop" onPress={() => go('workshop')} style={size} face={[styles.tile, styles.outline]}>
        <MiniTable width={tw - 16} {...bench} />
        <View style={[styles.row, { paddingRight: 0 }]}><Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.name, tw < 130 && styles.nameSmall, { color: C.chalk }]}>Workshop</Txt></View>
      </Tile>
    );
    const l = LESSONS[i], passed = done.includes(l.id), paint = passed ? MODE.learn : i === next ? CREAM : DARK, ink = { color: inkOn(paint) }, lock = locked({ lesson: i }, full);
    return (
      <Tile key={l.id} paint={paint} name={`Lesson ${i + 1}, ${l.title}, ${passed ? 'passed' : lock ? 'locked' : 'not passed'}`} onPress={() => learn(i)}
        style={size} face={[styles.tile, paint === DARK && styles.outline]}>
        <MiniTable width={tw - 16} {...tableOf(l)} />
        <View style={[styles.row, tw < 130 && { gap: 3, paddingRight: roomy ? 0 : 18 }]}>
          <Txt style={[styles.num, tw < 130 && styles.numSmall, ink, i !== next && { opacity: 0.7 }]}>{passed ? '✓' : i + 1}</Txt>
          <Txt numberOfLines={2} maxFontSizeMultiplier={tw < 130 ? 1 : 1.3} style={[styles.name, tw < 130 && styles.nameSmall, ink]}>{short(l)}</Txt>
        </View>
        <View style={styles.spin}>{lock ? <Glyph id="lock" size={tw < 130 ? 16 : 20} color={inkOn(paint)} /> : <SpinDot tip={l.ref.tip} size={tw < 130 ? 18 : 24} />}</View>
      </Tile>
    );
  };
  const extra = <>
    <View style={styles.pips}>{LESSONS.map(l => <View key={l.id} style={[styles.pip, done.includes(l.id) && { backgroundColor: MODE.learn[0] }]} />)}</View>
    <Txt style={styles.count}>{`${done.length} / ${LESSONS.length}`}</Txt>
  </>;
  const cols = Array.from({ length: Math.ceil(N / 2) }, (_, c) => [2 * c, 2 * c + 1].filter(i => i < N));
  const row = learnRow(cols.length, W, side, width, next), first = { x: g ? 0 : row.x, y: 0 }; // the two rows open on the next lesson before the first draw
  useLayoutEffect(() => { scroll.current?.scrollTo({ ...first, animated: false }); }, [land]);
  return (
    <Shell title="Learn" back={() => go('home')} extra={(land || wide) && extra}>
      {land ? (
        <Scroll key="h" scrollRef={scroll} horizontal contentOffset={first} starts={g ? undefined : row.starts} style={{ flex: 1, marginTop: 12, marginBottom: Math.max(pad.bottom, 16) }}
          contentContainerStyle={{ paddingHorizontal: side, gap: 8 }}>
          {g ? <View style={{ width: width - 2 * side, alignItems: 'center' }}>
            <View style={[styles.grid, { width: g.cols * W + (g.cols - 1) * 8, rowGap: rows ? rows.gap : 13, paddingTop: rows ? rows.top : 0 }]}>{Array.from({ length: N }, (_, i) => tile(i))}</View>
          </View> : cols.map((c, k) => <View key={k} style={{ gap: 13 }}>{c.map(tile)}</View>)}
        </Scroll>
      ) : (
        // the 20 pt: th is up to 20 pt over the last row, whose one name takes one line; so near a fit the strip comes once measured
        <Scroll key="v" style={{ flex: 1, marginBottom: Math.max(pad.bottom, 16) }} contentContainerStyle={{ paddingHorizontal: side, paddingTop: 12, gap: 12 }} starts={!gp && overflows(Math.ceil(N / 3), th(tw), 13, room - top, 20) ? 'more' : undefined}>
          {!wide && <View style={styles.strip}>{extra}</View>}
          <View style={[styles.grid, gp && rows && { width: gp.cols * tw + (gp.cols - 1) * 8, alignSelf: 'center', rowGap: rows.gap }]}>{Array.from({ length: N }, (_, i) => tile(i))}</View>
        </Scroll>
      )}
    </Shell>
  );
}

const styles = StyleSheet.create({
  tile: { paddingVertical: 8, paddingHorizontal: 8 },
  outline: { borderWidth: 1.5, borderColor: MODE.learn[0] },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 7, paddingRight: 26 },
  num: { fontFamily: FONT.display, fontSize: 22, lineHeight: 22 },
  numSmall: { fontSize: 16 },
  name: { fontFamily: FONT.display, fontSize: 15, lineHeight: 17, paddingTop: 3, flexShrink: 1 },
  nameSmall: { fontSize: 13, lineHeight: 15 },
  spin: { position: 'absolute', right: 9, bottom: 9 },
  pips: { flexDirection: 'row', gap: 3 },
  pip: { width: 8, height: 12, borderRadius: 1.5, backgroundColor: C.chalk + '22' },
  count: { fontFamily: FONT.semi, fontSize: 12, color: C.chalk, opacity: 0.8, fontVariant: ['tabular-nums'] },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, rowGap: 13 },
});
