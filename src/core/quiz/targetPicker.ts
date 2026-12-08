import type { Midi } from '../music/note';

/** Strategy for choosing the next target. Swap in a weighted (weak-spot) picker later. */
export interface TargetPicker {
  next(previous: Midi | null): Midi;
}

/**
 * Uniform random pick. Never repeats the previous target, so a still-ringing string
 * can't answer the next question by itself.
 */
export function createRandomPicker(pitches: readonly Midi[], rng: () => number = Math.random): TargetPicker {
  if (pitches.length === 0) throw new Error('No pitches to pick from');
  return {
    next(previous) {
      const pool = pitches.length > 1 ? pitches.filter((p) => p !== previous) : pitches;
      return pool[Math.floor(rng() * pool.length)] as Midi;
    },
  };
}
