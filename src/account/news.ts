// What's New (src/ui/NewsCard.tsx): one card a content release, on Home at launch, once a device, for a player who
// played before it. A content release is the version's major.minor (1.4): patches (1.4.1, 1.4.2) keep it, so they show
// nothing again and the store sheet (review.ts) asks once a release, not once a patch. NEWS names its release, so a
// minor bump with no new NEWS shows no stale card. Kept in news.json, per device, never synced (account.ts FILES).
export const release = (version: string) => version.split('.').slice(0, 2).join('.');
export type NewsMark = 'career' | 'piece' | 'case' | 'cues';
export const NEWS = {
  release: '1.5',
  items: [ // short enough for one line at 568 pt
    { mark: 'career', title: 'Career', line: '30 new stages, 3 new bosses' },
    { mark: 'cues', title: 'Boss cues', line: 'Win three more from bosses' },
    { mark: 'case', title: 'Tour Cases', line: 'One from each new boss' },
  ] as { mark: NewsMark; title: string; line: string }[],
};
export const readSeen = (t: string | null | undefined) => { let o: any = null; try { o = JSON.parse(t ?? 'null'); } catch {} return typeof o?.seen === 'string' ? o.seen : ''; };
// At launch: mark = save NEWS.release as seen (first launch of a new release on this device); show = and put the card up.
// A fresh player (nothing played) is marked and shown nothing: the news is all new to them.
export function launch(version: string, seen: string, fresh: boolean) {
  const mark = seen !== NEWS.release;
  return { mark, show: mark && !fresh && release(version) === NEWS.release };
}
