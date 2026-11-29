// Pass and play is a matched game: both players on House Cue stats with the perks off, whatever cues the phone owns.
import { CUES, stick } from '../progress/cues';

const MATCH_CUE = 'house';
export const STICK = stick(MATCH_CUE, true), GUIDE_AIM = CUES[MATCH_CUE].aim; // one cue for the shot and its guide
