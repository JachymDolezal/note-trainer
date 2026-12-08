import type { Midi } from './note';

export interface Tuning {
  id: string;
  name: string;
  /** Open-string pitches, index 0 = lowest string. */
  strings: readonly Midi[];
  /** Short names per string, same order. */
  stringNames: readonly string[];
}

export const BASS_4_STANDARD: Tuning = {
  id: 'bass4-standard',
  name: '4-string bass, standard (E A D G)',
  strings: [28, 33, 38, 43], // E1 A1 D2 G2
  stringNames: ['E', 'A', 'D', 'G'],
};

export const GUITAR_6_STANDARD: Tuning = {
  id: 'guitar6-standard',
  name: '6-string guitar, standard (E A D G B E)',
  strings: [40, 45, 50, 55, 59, 64], // E2 A2 D3 G3 B3 E4
  stringNames: ['E', 'A', 'D', 'G', 'B', 'e'],
};
