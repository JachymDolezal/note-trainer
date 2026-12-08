import { allPositions, midiAt, type FretPos } from './fretboard';
import { isNaturalPc, pitchClass, type Midi, type PitchClass } from './note';
import { scaleNotes, type Key, type ScaleId } from './scale';
import type { Tuning } from './tuning';

/** The part of the neck being trained. Notes outside it are never asked and are dimmed. */
export interface TrainingArea {
  fretMin: number;
  fretMax: number;
  /** String indexes (0 = lowest). Omitted = every string of the instrument. */
  strings?: readonly number[];
  key?: Key;
  scale?: ScaleId;
  naturalsOnly?: boolean;
}

/** Returns a pitch-class filter for the area's key/scale/naturals settings. */
export function pitchClassFilter(area: TrainingArea): (pc: PitchClass) => boolean {
  const scalePcs = area.key && area.scale ? new Set(scaleNotes(area.key, area.scale).map((n) => n.pc)) : null;
  return (pc) => (!scalePcs || scalePcs.has(pc)) && (!area.naturalsOnly || isNaturalPc(pc));
}

export function isInRegion(pos: FretPos, area: TrainingArea): boolean {
  return pos.fret >= area.fretMin && pos.fret <= area.fretMax && (!area.strings || area.strings.includes(pos.string));
}

export function isInArea(pos: FretPos, area: TrainingArea, tuning: Tuning): boolean {
  return isInRegion(pos, area) && pitchClassFilter(area)(pitchClass(midiAt(tuning, pos)));
}

export function areaPositions(area: TrainingArea, tuning: Tuning, fretCount: number): FretPos[] {
  const allowPc = pitchClassFilter(area);
  return allPositions(tuning, fretCount).filter(
    (p) => isInRegion(p, area) && allowPc(pitchClass(midiAt(tuning, p))),
  );
}

/** Unique pitches playable inside the area, ascending. These are the quiz targets. */
export function areaPitches(area: TrainingArea, tuning: Tuning, fretCount: number): Midi[] {
  const set = new Set(areaPositions(area, tuning, fretCount).map((p) => midiAt(tuning, p)));
  return [...set].sort((a, b) => a - b);
}

export function clipArea(area: TrainingArea, fretCount: number): TrainingArea {
  return { ...area, fretMax: Math.min(area.fretMax, fretCount), fretMin: Math.min(area.fretMin, fretCount) };
}
