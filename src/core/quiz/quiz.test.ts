import { describe, expect, it } from 'vitest';
import { judge } from './judge';
import { INITIAL_QUIZ, quizReducer } from './quizMachine';
import { createRandomPicker } from './targetPicker';
import type { Target } from './types';

const target = (midi: number): Target => ({ midi, spelling: { letter: 'C', acc: 0, octave: 2 } });

describe('judge', () => {
  it('exact pitch is correct, other octave is near or correct by policy', () => {
    expect(judge(36, 36, 'near')).toBe('correct');
    expect(judge(36, 48, 'near')).toBe('near');
    expect(judge(36, 48, 'correct')).toBe('correct');
    expect(judge(36, 38, 'near')).toBe('wrong');
  });
});

describe('quizReducer', () => {
  it('scores, tracks streak, and ignores answers during feedback', () => {
    let s = quizReducer(INITIAL_QUIZ, { type: 'start', target: target(36), t: 0 });
    s = quizReducer(s, { type: 'answer', midi: 36, t: 900, policy: 'near' });
    expect(s.phase).toBe('feedback');
    expect(s.stats).toMatchObject({ score: 1, streak: 1, attempts: 1, totalReactionMs: 900 });

    const same = quizReducer(s, { type: 'answer', midi: 40, t: 950, policy: 'near' });
    expect(same).toBe(s);

    s = quizReducer(s, { type: 'next', target: target(38), t: 1000 });
    s = quizReducer(s, { type: 'answer', midi: 40, t: 1500, policy: 'near' });
    expect(s.last?.verdict).toBe('wrong');
    expect(s.stats).toMatchObject({ score: 1, streak: 0, bestStreak: 1, wrong: 1 });
  });

  it('start resets stats', () => {
    let s = quizReducer(INITIAL_QUIZ, { type: 'start', target: target(36), t: 0 });
    s = quizReducer(s, { type: 'answer', midi: 36, t: 10, policy: 'near' });
    s = quizReducer(s, { type: 'start', target: target(40), t: 20 });
    expect(s.stats.score).toBe(0);
    expect(s.phase).toBe('awaiting');
  });
});

describe('random picker', () => {
  it('never repeats the previous target', () => {
    const p = createRandomPicker([36, 38, 40]);
    let prev: number | null = null;
    for (let i = 0; i < 200; i++) {
      const next = p.next(prev);
      expect(next).not.toBe(prev);
      prev = next;
    }
  });
});
