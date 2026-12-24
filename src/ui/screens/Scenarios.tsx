import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { profile } from '../../progress';
import { levelOf, PACKS } from '../../progress/profile';
import { isOpen, SCENARIOS, starCount, totalStars } from '../../scenarios/scenarios';
import { C, CREAM, DARK, FONT, MODE } from '../../theme';
import { Star, Stars } from '../CareerMarks';
import type { Props, ScenarioProps } from '../Menus';
import { MiniTable, miniH, tableOf } from '../MiniTable';
import { Scroll, Shell, Tile, useFrame } from '../shell';
import { Slab, Txt, TYPE } from '../slab';
import { fitGrid, spread, stretch } from '../stage';

const Lock = ({ color }: { color: string }) => (
  <View style={{ alignItems: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <View style={[styles.shackle, { borderColor: color }]} /><View style={[styles.lockBody, { backgroundColor: color }]} />
  </View>
);
let kept: number | undefined; // the chosen pack outlives the screen, so a table returns to it

// The packs as tabs and the chosen pack's tables as a grid of drawn layouts: a tap on an open table plays it.
// In a pack a clear opens the next two tables; a pack opens at a level.
export function Scenarios({ go, stars, play }: Pick<Props, 'go'> & ScenarioProps) {
  const { land, side, pad, width, fs } = useFrame(), { xp } = profile(), { level } = levelOf(xp), open = (i: number) => isOpen(i, stars, xp);
  // The first open table not yet cleared, else the first open one short of three stars.
  const at = SCENARIOS.map((_, i) => i).filter(open);
  const next = at.find(i => !((stars[SCENARIOS[i].id] ?? 0) & 1)) ?? at.find(i => starCount(stars[SCENARIOS[i].id]) < 3);
  const [pack, setPack] = useState(() => kept ?? SCENARIOS[next ?? 0].pack), pick = (p: number) => { kept = p; setPack(p); };
  const got = (p: number) => SCENARIOS.reduce((n, x) => n + (x.pack === p ? starCount(stars[x.id]) : 0), 0);
  const size = (p: number) => SCENARIOS.filter(x => x.pack === p).length, total = totalStars(stars);
  // landscape: six across at the full width where they fit, else the largest tables that fit the room under the tabs (a tile:
  // padding, table, foot, lip); the spare height in the tiles (a quarter more), then evenly above, between and under the
  // rows (./stage spread); portrait: the largest that fit, the spare in the tiles and the row gaps (20 pt at most); where
  // none fits, six across (portrait three) that scroll
  // shortcut: a tile's height is estimated from the web's line heights, not measured; if a native line height differs, the fitted
  // grid can overflow its room and show a More key: measure one tile with onLayout then
  const [box, setBox] = useState(0), [tabsH, setTabsH] = useState(0), th = (t: number) => 14 + miniH(t - 14) + 6 + 20 * fs + 5;
  const tables = SCENARIOS.flatMap((x, i) => (x.pack === pack ? [i] : [])), body = width - 2 * side, room = box - tabsH - 24;
  const g = box > 0 && tabsH > 0 ? fitGrid(tables.length, body, room, 8, 13, th, 90, land ? 6 : undefined) : null, cols = g ? g.cols : land ? 6 : 3;
  const tw = g ? g.w : (body - 8 * (cols - 1)) / cols, rows = g && (land ? spread(room, g.rows, th(tw), 13, 1.25 * th(tw)) : { ...stretch(room, g.rows, th(tw), 13), top: 0 }), packOpen = level >= PACKS[pack][1];
  const perRow = land ? PACKS.length : 3, tabW = Math.floor((width - 2 * side - 5 * (perRow - 1)) / perRow); // floored: fractions could add up past the row and wrap the last tab
  // a name too wide for its tab at 13 pt shows its first part ("Safeties"), and where that is still too wide, at 11 pt
  // shortcut: the width is estimated from the letters (Instrument Sans Bold at 13 pt, a little over); measure the text if a pack name ever fits badly
  const fits = (n: string, pt: number) => [...n].reduce((w, ch) => w + (/[iljtfr ]/.test(ch) ? 4.5 : /[mw]/.test(ch) ? 12.4 : /[A-Z0-9]/.test(ch) ? 9 : 7.7), 0) * (pt / 13) * fs <= tabW - 8;
  const tabName = (n: string): [string, number] => { const s = n.split(' and ')[0]; return fits(n, 13) ? [n, 13] : fits(s, 13) ? [s, 13] : [s, 11]; };
  return (
    // under 430 pt wide the strip has no room for the total beside "Scenarios" and a coins chip of five characters: each tab has its own "n/36"
    <Shell title="Scenarios" back={() => go('home')} extra={<View style={styles.count} accessible accessibilityRole="text" accessibilityLabel={`${total} of ${3 * SCENARIOS.length} stars`}><Star size={11} /><Txt numberOfLines={1} style={styles.total}>{width < 430 ? total : `${total} / ${3 * SCENARIOS.length}`}</Txt></View>}>
      <Scroll style={{ flex: 1, marginBottom: Math.max(pad.bottom, 16) }} contentContainerStyle={{ flexGrow: 1, paddingTop: 12, gap: 12 }} onLayout={e => setBox(e.nativeEvent.layout.height)}>
        {/* every pack in view: one row of nine in landscape, rows of three in portrait */}
        <View style={[styles.tabs, { paddingHorizontal: side }]} accessibilityRole="radiogroup" accessibilityLabel="Packs" onLayout={e => setTabsH(e.nativeEvent.layout.height)}>
          {PACKS.map(([name, lv], p) => {
            // a locked pack: a faint face (the chosen one at half strength) and lock; its name and level at 60% chalk (the chosen one's in full), so they can be read
            const on = p === pack, ok = level >= lv, ink = { color: C.chalk }, dim = !ok && { opacity: on ? 1 : C.lockText }, [label, pt] = tabName(name);
            return (
              <Slab key={name} paint={on ? (ok ? MODE.scenarios : [MODE.scenarios[0] + '80', MODE.scenarios[1] + '80']) : [ok ? C.keyOff : C.keyLock, 'transparent']} lip={on ? 3 : 0} radius={3} onPress={() => pick(p)} hitSlop={{ top: 5, bottom: 5 }}
                accessibilityRole="radio" accessibilityLabel={ok ? `${name}, ${got(p)} of ${3 * size(p)} stars` : `${name}, opens at level ${lv}`} accessibilityState={{ checked: on }} aria-checked={on}
                style={{ width: tabW, marginBottom: on ? 0 : 3 }} face={styles.tab}>
                <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.tabName, pt < 13 && { fontSize: pt }, ink, dim]}>{label}</Txt>
                <View style={styles.tabFoot}>{ok ? <><Star size={10} color={ink.color + 'BF'} /><Txt style={[styles.tabSmall, ink]}>{`${got(p)}/${3 * size(p)}`}</Txt></> : <><Lock color={C.chalk + '60'} /><Txt style={[styles.tabSmall, ink, dim]}>{`Lv ${lv}`}</Txt></>}</View>
              </Slab>
            );
          })}
        </View>
        <View style={[styles.grid, g ? { alignContent: 'flex-start', rowGap: rows ? rows.gap : 13, paddingTop: rows ? rows.top : 0, paddingHorizontal: side + (body - cols * tw - (cols - 1) * 8) / 2 } : { paddingHorizontal: side }]}>
          {tables.map((i, j) => {
            const x = SCENARIOS[i], ok = packOpen && open(i), k = starCount(stars[x.id]), paint = i === next ? CREAM : DARK, ink = { color: i === next ? C.ink : C.chalk };
            return (
              <Tile key={x.id} paint={paint} name={`${x.title}, ${k} of 3 stars${ok ? '' : ', locked'}`} onPress={ok ? () => play(i) : undefined}
                style={[{ width: tw, height: rows ? rows.th : undefined }, !ok && { opacity: 0.45 }]} face={styles.tile}>
                <View style={styles.pic}><MiniTable width={tw - 14} {...tableOf(x)} /></View>
                <View aria-hidden style={styles.foot}>{/* the tile's name says it */}
                  <Txt style={[styles.num, ink]}>{j + 1}</Txt>
                  {ok ? <Stars n={k} size={12} color={ink.color} />
                    : packOpen ? <Lock color={C.chalk} /> : <Txt style={[styles.tabSmall, ink]}>{`Lv ${PACKS[pack][1]}`}</Txt>}
                </View>
              </Tile>
            );
          })}
        </View>
      </Scroll>
    </Shell>
  );
}

const styles = StyleSheet.create({
  count: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  total: { fontFamily: FONT.bold, fontSize: 13, color: C.chalk, flexShrink: 1, ...TYPE.num },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  tab: { height: 40, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', gap: 1 },
  tabFoot: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabName: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16 },
  tabSmall: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, opacity: 0.75, ...TYPE.num },
  grid: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', columnGap: 8, rowGap: 13 }, // a grid that scrolls; a fitted one sits right under the tabs
  tile: { paddingVertical: 7, paddingHorizontal: 7 },
  pic: { flexGrow: 1, justifyContent: 'center' }, // a stretched tile: the table centred in its room, the foot at the bottom
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  num: { fontFamily: FONT.display, fontSize: 17, lineHeight: 20, ...TYPE.num },
  shackle: { width: 7, height: 5, borderWidth: 1.5, borderBottomWidth: 0, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  lockBody: { width: 10, height: 7, borderRadius: 1.5 },
});
