import { describe, expect, it } from 'vitest';
import { areaPitches, isInArea } from './area';
import { positionsOf } from './fretboard';
import { formatSpelling, hzToMidiFloat, midiToHz, spellSimple, spellingToMidi } from './note';
import { getPreset, PRESETS } from './presets';
import { createSpeller, scaleNotes } from './scale';
import { BASS_4_STANDARD, GUITAR_6_STANDARD } from './tuning';

const fmt = (m: number, speller = createSpeller()) => formatSpelling(speller(m), true);

describe('note', () => {
  it('maps open bass strings to the right pitches', () => {
    expect(BASS_4_STANDARD.strings.map((m) => fmt(m))).toEqual(['E1', 'A1', 'D2', 'G2']);
    expect(midiToHz(28)).toBeCloseTo(41.2, 1);
    expect(hzToMidiFloat(41.2034)).toBeCloseTo(28, 3);
  });

  it('maps open guitar strings to the right pitches', () => {
    expect(GUITAR_6_STANDARD.strings.map((m) => fmt(m))).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
  });

  it('spells with sharps or flats and round-trips', () => {
    expect(formatSpelling(spellSimple(34, 'sharp'), true)).toBe('A♯1');
    expect(formatSpelling(spellSimple(34, 'flat'), true)).toBe('B♭1');
    for (let m = 20; m < 80; m++) {
      expect(spellingToMidi(spellSimple(m, 'flat'))).toBe(m);
      expect(spellingToMidi(spellSimple(m, 'sharp'))).toBe(m);
    }
  });
});

describe('scale spelling', () => {
  it('spells F major with B♭, not A♯', () => {
    const notes = scaleNotes({ letter: 'F', acc: 0 }, 'major').map((n) => `${n.letter}${n.acc}`);
    expect(notes).toEqual(['F0', 'G0', 'A0', 'B-1', 'C0', 'D0', 'E0']);
    expect(fmt(34, createSpeller({ letter: 'F', acc: 0 }, 'major'))).toBe('B♭1');
  });

  it('spells the blues ♭5 as a flat', () => {
    const s = createSpeller({ letter: 'A', acc: 0 }, 'blues');
    expect(fmt(39, s)).toBe('E♭2');
  });

  it('uses sharps for G major chromatic notes and the F♯ scale tone', () => {
    const s = createSpeller({ letter: 'G', acc: 0 }, 'major');
    expect(fmt(30, s)).toBe('F♯1');
  });

  it('octave belongs to the letter for edge spellings', () => {
    // C♭ / B♯ style edge: spelling B♯2 must be MIDI 48 (= C3)
    expect(spellingToMidi({ letter: 'B', acc: 1, octave: 2 })).toBe(48);
  });
});

describe('fretboard + areas', () => {
  it('finds every position of a pitch', () => {
    // A2 (45): A string fret 12, D string fret 7, G string fret 2, E string fret 17 (>12)
    expect(positionsOf(45, BASS_4_STANDARD, 12)).toEqual([
      { string: 1, fret: 12 },
      { string: 2, fret: 7 },
      { string: 3, fret: 2 },
    ]);
    expect(positionsOf(45, BASS_4_STANDARD, 24)).toHaveLength(4);
  });

  it('naturals-only open position has only natural pitches', () => {
    const area = getPreset('open-0-3-naturals').area;
    const pitches = areaPitches(area, BASS_4_STANDARD, 12).map((m) => fmt(m));
    expect(pitches).toEqual(['E1', 'F1', 'G1', 'A1', 'B1', 'C2', 'D2', 'E2', 'F2', 'G2', 'A2']); // B2 is G-string fret 4, outside 0–3
  });

  it('scale presets only include scale tones', () => {
    const area = getPreset('e-minor-pent-0-3').area;
    expect(isInArea({ string: 0, fret: 3 }, area, BASS_4_STANDARD)).toBe(true); // G
    expect(isInArea({ string: 0, fret: 1 }, area, BASS_4_STANDARD)).toBe(false); // F
  });

  it('every preset has notes to quiz on 12 frets, on every instrument', () => {
    for (const tuning of [BASS_4_STANDARD, GUITAR_6_STANDARD]) {
      for (const p of PRESETS) expect(areaPitches(p.area, tuning, 12).length, `${tuning.id} ${p.id}`).toBeGreaterThan(3);
    }
  });

  it('presets cover all six guitar strings', () => {
    const area = getPreset('frets-0-5').area;
    expect(isInArea({ string: 5, fret: 0 }, area, GUITAR_6_STANDARD)).toBe(true); // high e
    // B3 (59): G string fret 4, B string open, D string fret 9 (outside 0–5)
    expect(positionsOf(59, GUITAR_6_STANDARD, 12)).toEqual([
      { string: 2, fret: 9 },
      { string: 3, fret: 4 },
      { string: 4, fret: 0 },
    ]);
  });
});
