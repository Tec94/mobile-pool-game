import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { addDays, dailyPick, daysBetween, streak, weekday } from '../../daily/daily';
import { SCENARIOS, starCount } from '../../scenarios/scenarios';
import { C, DARK, FONT, inkOn, MODE } from '../../theme';
import { tap } from '../../sound/play';
import { Stars } from '../CareerMarks';
import { DAYS, monthName, THEMES } from '../days';
import type { DailyProps, Props } from '../Menus';
import { MiniTable, tableOf } from '../MiniTable';
import { Panel, Shell, Split, Tile, useFrame, usePanel, useToast } from '../shell';
import { CHOSEN, Slab, Txt, TYPE } from '../slab';
import { stretch } from '../stage';

// Every daily table from the first one opened to today, a week a row ending on today: blue = has stars, dark = none,
// outlined = the chosen day, drawn on the right above Play. Every day plays at full pay. It opens on day, the day last played.
// Portrait: a player with under four weeks of days sees the weeks before the first day too, faint, as many of the four as fit with no
// scroll; rows that fit grow with their room (../stage stretch: a quarter taller, then the row gaps to 20 pt).
// shortcut: one cell per day, all rendered; window the grid if a player's days run into the hundreds.
export function Calendar({ go, daily, today, day, playDay }: Pick<Props, 'go'> & Omit<DailyProps, 'arm'>) {
  const days = Array.from({ length: daysBetween(daily.firstDay, today) + 1 }, (_, i) => addDays(daily.firstDay, i));
  const [k, setK] = useState(days.includes(day) ? day : today), run = streak(daily.stars, today).current, n = starCount(daily.stars[k]), [room, setRoom] = useState(0); // room = portrait: the grid's height less its padding, measured
  const { land, side, width, height, pad } = useFrame(), panel = usePanel(), left = land ? width - 2 * side - panel - 16 : width - 2 * side, cw = (left - 8 - 36) / 7, [toast, say] = useToast();
  const weeks = Math.ceil(days.length / 7), rows = land || !room ? weeks : Math.max(weeks, Math.min(4, Math.floor((room + 13) / (76 + 13)))), lead = rows * 7 - days.length;
  const fit = !land && room >= rows * 76 + (rows - 1) * 13 ? stretch(room, rows, 76, 13) : null, ch = land ? 96 : fit ? fit.th : 76;
  const small = !land || cw < 44, star = Math.min(small ? 10 : 12, Math.floor((cw - (small ? 8 : 14) - 2) / 3)); // small: a size down, so the date (568x320) and three stars fit the tile's width
  const name = (d: string) => `${DAYS[weekday(d)]} ${+d.slice(8, 10)} ${monthName(d)}`, head = `${DAYS[weekday(k)].slice(0, 3)} ${+k.slice(8, 10)} · ${THEMES[weekday(k)]}`;
  // The run: in the strip, or under 430 pt wide, where the strip cannot hold it beside the title, in the panel's head (12 pt taller with it).
  const narrow = width < 430, chip = run > 0 && <Slab paint={MODE.daily} lip={3} radius={3} accessible accessibilityRole="text" style={{ marginTop: 3 }} face={styles.run}><Txt style={styles.runText}>{`${run}-day run`}</Txt></Slab>;
  return (
    <Shell title="Daily Table" back={() => go('home')} extra={!narrow && chip}>
      <Split at={Infinity} onRoom={land ? undefined : h => setRoom(h - 8)} panel={
        <Panel always head={<><Txt numberOfLines={1} style={styles.head}>{head}</Txt>{narrow && chip}<View style={{ flex: 1 }} /><Stars n={n} size={14} /></>}
          // portrait: no wider than lets the panel (head, gaps, button: 136 pt with the table) keep to its 60% of the body (strip and gutters: 52 pt)
          picture={w => <MiniTable width={land ? w : Math.min(w, (0.6 * (height - pad.top - 52 - Math.max(pad.bottom, 16)) - 136 - (narrow && chip ? 12 : 0)) / 0.56)} {...tableOf(SCENARIOS[dailyPick(k, SCENARIOS)])} />}
          cta={{ label: 'Play', name: `Play ${name(k)}, ${THEMES[weekday(k)]}`, onPress: () => playDay(k) }} />}>
        <View style={[styles.grid, !land && { alignContent: 'flex-end' }, fit && { rowGap: fit.gap }]}>
          {/* the days before the first one first, faint, so each row is a full week that ends on today's weekday: a tap says when the tables start, a screen reader skips them */}
          {Array.from({ length: lead }, (_, i) => addDays(daily.firstDay, i - lead)).map(d => (
            <Pressable key={d} onPress={() => { tap(); say(`Your daily tables start on ${name(daily.firstDay)}.`); }} aria-hidden tabIndex={-1} style={{ width: cw, height: ch, opacity: 0.35 }}>{({ pressed }) => (
              <Slab paint={DARK} down={pressed} style={{ flex: 1 }} face={[styles.cell, small && { paddingHorizontal: 4 }]}>
                <Txt style={[styles.wd, { color: C.chalk }]}>{DAYS[weekday(d)][0]}</Txt>
                <Txt style={[styles.date, { color: C.chalk }, small && { fontSize: 18, lineHeight: 21 }]}>{+d.slice(8, 10)}</Txt>
              </Slab>
            )}</Pressable>
          ))}
          {days.map((d, i) => {
            const got = starCount(daily.stars[d]), paint = got ? MODE.daily : DARK, ink = { color: inkOn(paint) }, first = i === 0 || d.endsWith('-01');
            return (
              <Tile key={d} paint={paint} name={`${name(d)}, ${got} of 3 stars${d === today ? ', today' : ''}`} onPress={() => setK(d)} style={[{ width: cw, height: ch }, d === k && CHOSEN]} face={[styles.cell, small && { paddingHorizontal: 4 }]}>
                <Txt style={[styles.wd, ink]}>{DAYS[weekday(d)][0]}{first && <Txt style={{ opacity: 0.6 }}>{` ${monthName(d).slice(0, 3)}`}</Txt>}</Txt>
                <Txt style={[styles.date, ink, small && { fontSize: 18, lineHeight: 21 }]}>{+d.slice(8, 10)}</Txt>
                <View aria-hidden style={styles.stars}><Stars n={got} size={star} color={ink.color} /></View>{/* the tile's name says them */}
              </Tile>
            );
          })}
        </View>
      </Split>
      {toast}
    </Shell>
  );
}

const styles = StyleSheet.create({
  run: { minHeight: 26, paddingHorizontal: 9, justifyContent: 'center' },
  runText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.ink },
  head: { fontFamily: FONT.display, fontSize: 17, lineHeight: 20, color: C.chalk, flexShrink: 1 },
  grid: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', columnGap: 6, rowGap: 13, padding: 4 }, // 4 = the chosen day's outline, which the scroll view would cut; a short grid sits mid-column; in portrait, down by the panel under it
  cell: { paddingVertical: 6, paddingHorizontal: 7 },
  wd: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 13, opacity: 0.8 },
  date: { fontFamily: FONT.display, fontSize: 24, lineHeight: 27, ...TYPE.num },
  stars: { marginTop: 'auto', paddingTop: 4 }, // at the tile's foot, so a taller tile keeps its day on top
});
