import { describe, expect, it } from 'vitest';
import { INITIAL_QUIZ, quizReducer } from '../core/quiz/quizMachine';
import { buildTrainingContext } from '../state/trainingContext';
import { buildMarkers, type MarkerInput } from './markers';

const ctx = buildTrainingContext({ instrumentId: 'bass4', presetId: 'frets-0-5', fretCount: 12 });
const base: MarkerInput = {
  mode: 'free',
  ctx,
  showNoteLabels: false,
  showScaleOverlay: false,
  hints: { letter: true, staff: true, autoPlaySound: false, positions: false },
  lastNote: null,
  quiz: INITIAL_QUIZ,
};

describe('buildMarkers', () => {
  it('free play shows every position of the played pitch', () => {
    const m = buildMarkers({ ...base, lastNote: { midi: 45, source: 'mic', t: 0, sounding: true } });
    expect(m.map((x) => [x.pos.string, x.pos.fret, x.kind, x.dim])).toEqual([
      [1, 12, 'played', true],
      [2, 7, 'played', true],
      [3, 2, 'played', false],
    ]);
  });

  it('a click shows only the clicked position', () => {
    const m = buildMarkers({
      ...base,
      lastNote: { midi: 45, pos: { string: 2, fret: 7 }, source: 'click', t: 0, sounding: true },
    });
    expect(m).toHaveLength(1);
  });

  it('wrong answer shows red played note and reveals the target inside the area', () => {
    let quiz = quizReducer(INITIAL_QUIZ, {
      type: 'start',
      target: { midi: 31, spelling: { letter: 'G', acc: 0, octave: 1 } },
      t: 0,
    });
    quiz = quizReducer(quiz, { type: 'answer', midi: 33, t: 500, policy: 'near' });
    const m = buildMarkers({ ...base, mode: 'quiz', quiz });
    expect(m.find((x) => x.kind === 'target')?.pos).toEqual({ string: 0, fret: 3 });
    expect(m.filter((x) => x.kind === 'wrong').map((x) => x.pos)).toEqual([
      { string: 0, fret: 5 },
      { string: 1, fret: 0 },
    ]);
  });
});

describe('buildMarkers on guitar', () => {
  const guitar = buildTrainingContext({ instrumentId: 'guitar6', presetId: 'frets-0-5', fretCount: 12 });

  it('uses the guitar tuning and shows every guitar position of a pitch', () => {
    expect(guitar.instrument.clef).toBe('treble');
    // E4 (64): high e open, B fret 5, G fret 9, D fret 14 (> 12)
    const m = buildMarkers({ ...base, ctx: guitar, lastNote: { midi: 64, source: 'mic', t: 0, sounding: true } });
    expect(m.map((x) => [x.pos.string, x.pos.fret, x.dim])).toEqual([
      [3, 9, true],
      [4, 5, false],
      [5, 0, false],
    ]);
  });
});
