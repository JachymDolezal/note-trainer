import type { FretPos } from '../music/fretboard';
import type { Midi } from '../music/note';
import { judge } from './judge';
import type { Attempt, NearMissPolicy, Target } from './types';

export type QuizPhase = 'idle' | 'awaiting' | 'feedback';

export interface QuizStats {
  score: number;
  attempts: number;
  correct: number;
  near: number;
  wrong: number;
  streak: number;
  bestStreak: number;
  totalReactionMs: number;
}

export interface QuizState {
  phase: QuizPhase;
  target: Target | null;
  /** When the current target was shown (ms, same clock as the actions' t). */
  shownAt: number;
  last: Attempt | null;
  stats: QuizStats;
}

export const EMPTY_STATS: QuizStats = {
  score: 0,
  attempts: 0,
  correct: 0,
  near: 0,
  wrong: 0,
  streak: 0,
  bestStreak: 0,
  totalReactionMs: 0,
};

export const INITIAL_QUIZ: QuizState = { phase: 'idle', target: null, shownAt: 0, last: null, stats: EMPTY_STATS };

export type QuizAction =
  | { type: 'start'; target: Target; t: number }
  | { type: 'answer'; midi: Midi; pos?: FretPos; t: number; policy: NearMissPolicy }
  | { type: 'next'; target: Target; t: number }
  | { type: 'stop' };

/**
 * Pure quiz state machine: idle → awaiting → (answer) → feedback → (next) → awaiting …
 * Randomness and timers live outside (the store), so this stays deterministic and testable.
 */
export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'start':
      return { phase: 'awaiting', target: action.target, shownAt: action.t, last: null, stats: EMPTY_STATS };

    case 'next':
      if (state.phase === 'idle') return state;
      return { ...state, phase: 'awaiting', target: action.target, shownAt: action.t };

    case 'answer': {
      if (state.phase !== 'awaiting' || !state.target) return state;
      const verdict = judge(state.target.midi, action.midi, action.policy);
      const reactionMs = action.t - state.shownAt;
      const s = state.stats;
      const streak = verdict === 'correct' ? s.streak + 1 : 0;
      const stats: QuizStats = {
        score: s.score + (verdict === 'correct' ? 1 : 0),
        attempts: s.attempts + 1,
        correct: s.correct + (verdict === 'correct' ? 1 : 0),
        near: s.near + (verdict === 'near' ? 1 : 0),
        wrong: s.wrong + (verdict === 'wrong' ? 1 : 0),
        streak,
        bestStreak: Math.max(s.bestStreak, streak),
        totalReactionMs: s.totalReactionMs + reactionMs,
      };
      const last: Attempt = {
        target: state.target,
        playedMidi: action.midi,
        ...(action.pos ? { playedPos: action.pos } : {}),
        verdict,
        reactionMs,
      };
      return { ...state, phase: 'feedback', last, stats };
    }

    case 'stop':
      return { ...state, phase: 'idle', target: null };
  }
}
