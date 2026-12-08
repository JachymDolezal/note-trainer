import { BASS_4_STANDARD, GUITAR_6_STANDARD, type Tuning } from './tuning';

export type Clef = 'bass' | 'treble';

/** Everything that differs between instruments: strings, notation and the pitch range to listen for. */
export interface Instrument {
  id: string;
  /** "Bass", "Guitar" — used in titles. */
  name: string;
  /** Label in the instrument picker. */
  label: string;
  tuning: Tuning;
  clef: Clef;
  /** Written pitch is this many octaves above sounding pitch (bass and guitar are both notated 8va). */
  notationOctaveShift: number;
  /** Accepted fundamental range for pitch detection, Hz. */
  minHz: number;
  maxHz: number;
  /** Input lowpass cutoff, Hz: weakens upper harmonics to avoid octave-up errors. */
  lowpassHz: number;
}

export const BASS_4: Instrument = {
  id: 'bass4',
  name: 'Bass',
  label: 'Bass (4-string)',
  tuning: BASS_4_STANDARD,
  clef: 'bass',
  notationOctaveShift: 1,
  minHz: 35, // below low E (41 Hz)
  maxHz: 420, // above G string fret 24 (392 Hz)
  lowpassHz: 900,
};

export const GUITAR_6: Instrument = {
  id: 'guitar6',
  name: 'Guitar',
  label: 'Guitar (6-string)',
  tuning: GUITAR_6_STANDARD,
  clef: 'treble',
  notationOctaveShift: 1,
  minHz: 70, // below low E (82 Hz)
  maxHz: 1400, // above high e fret 24 (1319 Hz)
  lowpassHz: 1800,
};

export const INSTRUMENTS: readonly Instrument[] = [BASS_4, GUITAR_6];

export const DEFAULT_INSTRUMENT_ID = BASS_4.id;

export function getInstrument(id: string): Instrument {
  return INSTRUMENTS.find((i) => i.id === id) ?? BASS_4;
}
