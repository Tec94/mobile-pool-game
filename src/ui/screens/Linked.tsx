// The web game opened by the link of a table on the Shelf (runout.win/t/<id>): the table is asked for and played at once.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SAY } from '../../online/shelf';
import { C, FONT } from '../../theme';
import { newTable } from '../BenchCards';
import type { Props, WorkshopProps } from '../Menus';
import { Cta, Shell, useFrame } from '../shell';
import { Txt } from '../slab';
import { oneTable } from '../useShelf';

export function Linked({ go, bench, link }: Pick<Props, 'go'> & WorkshopProps & { link: string }) {
  const { side } = useFrame(), [say, setSay] = useState(SAY.loading), [no, setNo] = useState(''), [tries, again] = useState(0);
  useEffect(() => {
    let on = true; setSay(SAY.loading);
    (link === 'none' ? Promise.resolve('none' as const) : oneTable(link)).then(r => { if (!on) return; if (r === 'none') setSay(SAY.off); else if (r) bench({ ...r, link: true }); else setSay(SAY.gone); });
    return () => { on = false; };
  }, [tries]);
  const make = () => { const i = newTable(); if (typeof i === 'number') bench(i); else setNo(i); };
  return (
    <Shell title="Workshop" back={() => go('home')}>
      <View style={[styles.body, { paddingHorizontal: side }]}>
        <Txt role="status" style={styles.say}>{no || say}</Txt>
        {say !== SAY.loading && <View style={styles.key}>{say === SAY.off ? <Cta small label="Make your own" onPress={make} /> : <Cta small label="Try again" onPress={() => again(tries + 1)} />}</View>}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  say: { color: C.chalk, fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, textAlign: 'center', maxWidth: 420 },
  key: { width: 200 },
});
