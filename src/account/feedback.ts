// In-game feedback: a mood and a note, sent to POST /api/feedback (site/worker.js feedback), read by Jack with
// `npm run feedback` in site/. The store's rating sheet (review.ts) stays apart: no answer here decides who sees it, and
// nothing pays for a rating (App Review 5.6.1 and section 3, Play's ratings policy). A written note pays REWARD, at most
// once in EVERY days (stash.noteDay, synced, so a second device does not pay again).
// The results card nudges (one line) from AFTER finished matches, at most once in EVERY days, never on the match the
// rating sheet asked on, and not in the days after a note was sent. The nudge's day is kept in feedback.json, per device.
import { daysBetween, isDay } from '../daily/daily.ts';
import type { Drop } from '../progress/loot.ts';

export const AFTER = 5, EVERY = 7, NOTE_MIN = 20, NOTE_MAX = 1000;
export const REWARD: Drop[] = [{ kind: 'case', case: 'hard', n: 1 }]; // Jack's call on the size (default: one Hard Case)
export const MOODS = ['Not great', "It's OK", 'Love it'] as const; // 0..2, sent as the index

const gone = (mark: unknown, today: string) => !isDay(mark) || daysBetween(mark, today) >= EVERY;
export const readShown = (t: string | null | undefined): string => { try { const o = JSON.parse(t ?? 'null'); return isDay(o?.shown) ? o.shown : ''; } catch { return ''; } };
// matches = finished matches (review.json n); asked = the rating sheet asked on this match; shown = the nudge's last day; sent = stash.noteDay.
export const nudges = (matches: number, asked: boolean, shown: string, sent: unknown, today: string) => matches >= AFTER && !asked && gone(shown, today) && gone(sent, today);
// A note pays when it is a sentence (NOTE_MIN characters, spaces at the ends not counted) and none paid in the last EVERY days.
export const pays = (note: string, sent: unknown, today: string) => note.trim().length >= NOTE_MIN && gone(sent, today);
// What is sent: mood 0..2 or null, the note cut to NOTE_MAX, where it came from (results | settings | news), the match it follows
// (results: game, opponent, won or lost; '' from Settings), the app's version and OS, the player's level.
export const body = (mood: number | null, note: string, at: string, mode: string, v: string, os: string, level: number) =>
  ({ mood, note: note.trim().slice(0, NOTE_MAX), at, mode, v, os, level });
