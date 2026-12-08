import type { FretPos } from '../music/fretboard';
import type { Midi, Spelling } from '../music/note';

/** The note the player must find. An exact pitch (octave matters), spelled for display. */
export interface Target {
  midi: Midi;
  spelling: Spelling;
}

export type Verdict = 'correct' | 'near' | 'wrong';

/** Same letter, wrong octave: count as correct, or show yellow "right note, wrong place". */
export type NearMissPolicy = 'correct' | 'near';

export interface Attempt {
  target: Target;
  playedMidi: Midi;
  playedPos?: FretPos;
  verdict: Verdict;
  reactionMs: number;
}

/**
 * How a quiz asks for a note (prompts). The answer channel is "play it" for now;
 * "type/click the name" (README modes 3 and 5) will plug in alongside.
 */
export interface Hints {
  letter: boolean;
  staff: boolean;
  /** Play the target sound automatically when it appears (the 🔊 button is always there). */
  autoPlaySound: boolean;
  /** Reveal the target's positions on the fretboard (learning aid). */
  positions: boolean;
}
