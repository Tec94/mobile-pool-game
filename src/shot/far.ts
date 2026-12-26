// The aim guide worked out off the JS thread, on a worklet runtime of its own: the AI's runtime (src/ai/think.ts) is
// serial and a think that was dropped still runs to its end there, which would hold a guide for seconds.
// Copies go across: a value handed to a worklet is frozen in dev builds.
import { Platform } from 'react-native';
import { createWorkletRuntime, runOnRuntimeAsync, type WorkletRuntime } from 'react-native-worklets';
import type { Ball, Cue, Pieces, Shot } from '../physics/engine';
import { aimGuide } from './aim';
import { ahead, type State } from '../rules/rules';

export type Guide = ReturnType<typeof aimGuide>;
export interface GuideAsk { B: Ball[]; shot: Shot; aim: number; budget: number; stick: Cue; real?: boolean; scale?: number; trick?: string; pc?: Pieces } // real, scale, trick, pc: see aimGuide
export const nearGuide = (a: GuideAsk): Guide => aimGuide(a.B, a.shot, a.aim, a.budget, a.stick, a.real, a.scale, a.trick, a.pc);
// null = no worklet runtime here (web).
let rt: WorkletRuntime | null | undefined; // undefined = not made yet, null = cannot be made here
export function farGuide(): ((a: GuideAsk) => Promise<Guide>) | null {
  if (rt === undefined) { try { rt = Platform.OS === 'web' ? null : createWorkletRuntime({ name: 'guide' }); } catch { rt = null; } }
  const r = rt;
  return r && (a => { try { return runOnRuntimeAsync(r, aimGuide, a.B.map(b => ({ ...b })), { ...a.shot }, a.aim, a.budget, { ...a.stick }, !!a.real, a.scale ?? 1, a.trick ?? '', a.pc && { walls: a.pc.walls.map(w => [...w]), posts: a.pc.posts.map(q => [...q]) }); } catch (e) { return Promise.reject(e); } });
}
// A whole shot played ahead (rules.ts ahead), on the same runtime. On web: on the JS thread, after a moment.
export function farAhead(B: Ball[], ids: number[], s: State, shot: Shot, stick: Cue): Promise<ReturnType<typeof ahead>> {
  const args: Parameters<typeof ahead> = [B.map(b => ({ ...b })), [...ids], JSON.parse(JSON.stringify(s)), { ...shot }, { ...stick }];
  farGuide(); const r = rt;
  if (r) { try { return runOnRuntimeAsync(r, ahead, ...args); } catch (e) { return Promise.reject(e); } }
  return new Promise((ok, no) => setTimeout(() => { try { ok(ahead(...args)); } catch (e) { no(e); } }, 0));
}
