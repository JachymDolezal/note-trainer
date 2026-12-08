import {
  LETTERS,
  LETTER_PC,
  accidentalFor,
  pitchClass,
  spellSimple,
  spellWith,
  type Accidental,
  type Letter,
  type Midi,
  type PitchClass,
  type Spelling,
  type SpellingPreference,
} from './note';

/** A key tonic, e.g. { letter: 'B', acc: -1 } for B♭. */
export interface Key {
  letter: Letter;
  acc: Accidental;
}

export type ScaleId =
  | 'major'
  | 'naturalMinor'
  | 'majorPentatonic'
  | 'minorPentatonic'
  | 'blues'
  | 'mixolydian'
  | 'dorian';

/**
 * Each step is [semitones above tonic, scale degree 1..7].
 * The degree picks the letter, so F major spells B♭ (degree 4) rather than A♯.
 */
export interface ScaleDef {
  id: ScaleId;
  name: string;
  steps: ReadonlyArray<readonly [number, number]>;
}

export const SCALES: Readonly<Record<ScaleId, ScaleDef>> = {
  major: { id: 'major', name: 'Major', steps: [[0, 1], [2, 2], [4, 3], [5, 4], [7, 5], [9, 6], [11, 7]] },
  naturalMinor: {
    id: 'naturalMinor',
    name: 'Natural minor',
    steps: [[0, 1], [2, 2], [3, 3], [5, 4], [7, 5], [8, 6], [10, 7]],
  },
  majorPentatonic: { id: 'majorPentatonic', name: 'Major pentatonic', steps: [[0, 1], [2, 2], [4, 3], [7, 5], [9, 6]] },
  minorPentatonic: { id: 'minorPentatonic', name: 'Minor pentatonic', steps: [[0, 1], [3, 3], [5, 4], [7, 5], [10, 7]] },
  blues: { id: 'blues', name: 'Blues', steps: [[0, 1], [3, 3], [5, 4], [6, 5], [7, 5], [10, 7]] },
  mixolydian: {
    id: 'mixolydian',
    name: 'Mixolydian',
    steps: [[0, 1], [2, 2], [4, 3], [5, 4], [7, 5], [9, 6], [10, 7]],
  },
  dorian: { id: 'dorian', name: 'Dorian', steps: [[0, 1], [2, 2], [3, 3], [5, 4], [7, 5], [9, 6], [10, 7]] },
};

export interface ScaleNote {
  pc: PitchClass;
  letter: Letter;
  acc: Accidental;
  degree: number;
  isRoot: boolean;
}

export function scaleNotes(key: Key, scaleId: ScaleId): ScaleNote[] {
  const tonicPc = pitchClass(LETTER_PC[key.letter] + key.acc);
  const tonicIdx = LETTERS.indexOf(key.letter);
  return SCALES[scaleId].steps.map(([semis, degree]) => {
    const pc = pitchClass(tonicPc + semis);
    const letter = LETTERS[(tonicIdx + degree - 1) % 7] as Letter;
    return { pc, letter, acc: accidentalFor(letter, pc), degree, isRoot: semis === 0 };
  });
}

export function formatKey(key: Key): string {
  return `${key.letter}${key.acc === -1 ? '♭' : key.acc === 1 ? '♯' : ''}`;
}

export type Speller = (midi: Midi) => Spelling;

/**
 * Spells notes in the context of a key/scale: scale tones get their proper letter,
 * other notes use flats if the scale itself contains flats, sharps otherwise.
 */
export function createSpeller(key?: Key, scaleId?: ScaleId): Speller {
  if (!key || !scaleId) return (m) => spellSimple(m, key && key.acc < 0 ? 'flat' : 'sharp');
  const notes = scaleNotes(key, scaleId);
  const byPc = new Map(notes.map((n) => [n.pc, n]));
  const pref: SpellingPreference = notes.some((n) => n.acc < 0) || key.acc < 0 ? 'flat' : 'sharp';
  return (m) => {
    const n = byPc.get(pitchClass(m));
    return n ? spellWith(m, n.letter, n.acc) : spellSimple(m, pref);
  };
}
