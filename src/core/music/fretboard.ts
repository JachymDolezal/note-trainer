import type { Midi } from './note';
import type { Tuning } from './tuning';

/** string 0 = lowest string (low E on standard bass). fret 0 = open string. */
export interface FretPos {
  string: number;
  fret: number;
}

export const posKey = (p: FretPos): string => `${p.string}:${p.fret}`;

export const samePos = (a: FretPos, b: FretPos): boolean => a.string === b.string && a.fret === b.fret;

export function midiAt(tuning: Tuning, pos: FretPos): Midi {
  const open = tuning.strings[pos.string];
  if (open === undefined) throw new Error(`No string ${pos.string} in tuning ${tuning.id}`);
  return open + pos.fret;
}

/** Every position on the board (frets 0..fretCount) that produces this exact pitch. */
export function positionsOf(midi: Midi, tuning: Tuning, fretCount: number): FretPos[] {
  const out: FretPos[] = [];
  tuning.strings.forEach((open, string) => {
    const fret = midi - open;
    if (fret >= 0 && fret <= fretCount) out.push({ string, fret });
  });
  return out;
}

export function allPositions(tuning: Tuning, fretCount: number): FretPos[] {
  const out: FretPos[] = [];
  for (let string = 0; string < tuning.strings.length; string++) {
    for (let fret = 0; fret <= fretCount; fret++) out.push({ string, fret });
  }
  return out;
}
