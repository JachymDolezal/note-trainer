/** MIDI note number. E1 (low E on bass) = 28, A4 = 69. */
export type Midi = number;
/** 0..11, C = 0. */
export type PitchClass = number;

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
/** -2 = double flat … +2 = double sharp. */
export type Accidental = -2 | -1 | 0 | 1 | 2;

/** A note spelled for display/notation (B♭1 and A♯1 are the same Midi, different Spelling). */
export interface Spelling {
  letter: Letter;
  acc: Accidental;
  octave: number;
}

export const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_PC: Readonly<Record<Letter, PitchClass>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export const DEFAULT_A4_HZ = 440;

export const pitchClass = (m: Midi): PitchClass => ((m % 12) + 12) % 12;

export const isNaturalPc = (pc: PitchClass): boolean => [0, 2, 4, 5, 7, 9, 11].includes(pc);

export const midiToHz = (m: Midi, a4 = DEFAULT_A4_HZ): number => a4 * 2 ** ((m - 69) / 12);

/** Fractional MIDI value; round it for the nearest note, the remainder ×100 gives cents. */
export const hzToMidiFloat = (hz: number, a4 = DEFAULT_A4_HZ): number => 69 + 12 * Math.log2(hz / a4);

export type SpellingPreference = 'sharp' | 'flat';

/** Accidental needed so that `letter` sounds as pitch class `pc` (wraps to -2..2). */
export function accidentalFor(letter: Letter, pc: PitchClass): Accidental {
  let diff = pc - LETTER_PC[letter];
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  if (diff < -2 || diff > 2) throw new Error(`Cannot spell pc ${pc} with letter ${letter}`);
  return diff as Accidental;
}

/** Midi for a spelling. Octave belongs to the letter (B♯3 = C4). */
export function spellingToMidi(s: Spelling): Midi {
  return (s.octave + 1) * 12 + LETTER_PC[s.letter] + s.acc;
}

/** Spell a Midi given a letter + accidental for its pitch class (octave is derived). */
export function spellWith(midi: Midi, letter: Letter, acc: Accidental): Spelling {
  const octave = Math.floor((midi - acc - LETTER_PC[letter]) / 12) - 1;
  return { letter, acc, octave };
}

/** Context-free spelling: naturals as-is, black keys as sharps or flats. */
export function spellSimple(midi: Midi, pref: SpellingPreference = 'sharp'): Spelling {
  const pc = pitchClass(midi);
  const natural = LETTERS.find((l) => LETTER_PC[l] === pc);
  if (natural) return spellWith(midi, natural, 0);
  const letter = LETTERS.find((l) => LETTER_PC[l] === (pref === 'sharp' ? pc - 1 : (pc + 1) % 12));
  if (!letter) throw new Error(`unreachable pc ${pc}`);
  return spellWith(midi, letter, pref === 'sharp' ? 1 : -1);
}

const ACC_SYMBOL: Record<Accidental, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

export function accidentalSymbol(acc: Accidental): string {
  return ACC_SYMBOL[acc];
}

/** "B♭", or "B♭1" with octave. */
export function formatSpelling(s: Spelling, withOctave = false): string {
  return `${s.letter}${ACC_SYMBOL[s.acc]}${withOctave ? s.octave : ''}`;
}
