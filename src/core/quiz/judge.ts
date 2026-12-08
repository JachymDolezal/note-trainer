import { pitchClass, type Midi } from '../music/note';
import type { NearMissPolicy, Verdict } from './types';

/** Exact pitch on any string is correct; same letter in another octave is a near miss. */
export function judge(targetMidi: Midi, playedMidi: Midi, policy: NearMissPolicy): Verdict {
  if (targetMidi === playedMidi) return 'correct';
  if (pitchClass(targetMidi) === pitchClass(playedMidi)) return policy === 'correct' ? 'correct' : 'near';
  return 'wrong';
}
