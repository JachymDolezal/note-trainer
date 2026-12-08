import { create } from 'zustand';
import type { NoteEvent, NoteSource } from '../core/input/noteEvent';
import type { FretPos } from '../core/music/fretboard';
import type { Midi } from '../core/music/note';
import { INITIAL_QUIZ, quizReducer, type QuizAction, type QuizState } from '../core/quiz/quizMachine';
import { createRandomPicker, type TargetPicker } from '../core/quiz/targetPicker';
import type { Target, Verdict } from '../core/quiz/types';
import { audioEngine } from './audio';
import { useSettings } from './settingsStore';
import { currentTrainingContext } from './trainingContext';

export type Mode = 'free' | 'quiz';

export interface LastNote {
  midi: Midi;
  pos?: FretPos;
  source: NoteSource;
  t: number;
  sounding: boolean;
}

/** How long feedback stays before the next target (ms). */
export const FEEDBACK_MS: Record<Verdict, number> = { correct: 650, near: 1500, wrong: 1800 };
const TARGET_SOUND_MS = 1100;

interface SessionState {
  mode: Mode;
  lastNote: LastNote | null;
  quiz: QuizState;
  /** Set when the quiz can't start (e.g. empty area). */
  notice: string | null;

  setMode: (mode: Mode) => void;
  startQuiz: () => void;
  stopQuiz: () => void;
  skip: () => void;
  playTarget: () => void;
  handleNote: (e: NoteEvent) => void;
}

// Side-effect state the reducer must not hold.
let picker: TargetPicker | null = null;
let feedbackTimer: ReturnType<typeof setTimeout> | undefined;

function makeTarget(previous: Midi | null): Target | null {
  if (!picker) return null;
  const midi = picker.next(previous);
  return { midi, spelling: currentTrainingContext().speller(midi) };
}

export const useSession = create<SessionState>()((set, get) => {
  const dispatch = (action: QuizAction) => set((s) => ({ quiz: quizReducer(s.quiz, action) }));

  const presentTarget = (target: Target) => {
    if (useSettings.getState().hints.autoPlaySound) audioEngine.playNote(target.midi, TARGET_SOUND_MS);
  };

  const advance = () => {
    const target = makeTarget(get().quiz.target?.midi ?? null);
    if (!target) return;
    dispatch({ type: 'next', target, t: performance.now() });
    presentTarget(target);
  };

  return {
    mode: 'free',
    lastNote: null,
    quiz: INITIAL_QUIZ,
    notice: null,

    setMode: (mode) => {
      if (mode === get().mode) return;
      set({ mode });
      if (mode === 'quiz') get().startQuiz();
      else get().stopQuiz();
    },

    startQuiz: () => {
      clearTimeout(feedbackTimer);
      const { pitches } = currentTrainingContext();
      if (pitches.length === 0) {
        picker = null;
        set({ notice: 'This training area has no notes. Pick another preset.', quiz: INITIAL_QUIZ });
        return;
      }
      picker = createRandomPicker(pitches);
      const target = makeTarget(null);
      if (!target) return;
      set({ notice: null, lastNote: null });
      dispatch({ type: 'start', target, t: performance.now() });
      presentTarget(target);
    },

    stopQuiz: () => {
      clearTimeout(feedbackTimer);
      picker = null;
      dispatch({ type: 'stop' });
    },

    skip: () => {
      if (get().quiz.phase === 'idle') return;
      clearTimeout(feedbackTimer);
      advance();
    },

    playTarget: () => {
      const target = get().quiz.target;
      if (target) audioEngine.playNote(target.midi, TARGET_SOUND_MS);
    },

    handleNote: (e) => {
      if (e.type === 'off') {
        const last = get().lastNote;
        if (last && last.source === e.source && last.sounding) set({ lastNote: { ...last, sounding: false } });
        return;
      }

      set({
        lastNote: { midi: e.midi, source: e.source, t: e.t, sounding: true, ...(e.pos ? { pos: e.pos } : {}) },
      });

      const { mode, quiz } = get();
      if (mode === 'free') {
        if (e.source === 'click' && useSettings.getState().clickPlaysSound) audioEngine.playNote(e.midi, 900);
        return;
      }

      if (quiz.phase !== 'awaiting') return;
      dispatch({
        type: 'answer',
        midi: e.midi,
        t: e.t,
        policy: useSettings.getState().nearMissPolicy,
        ...(e.pos ? { pos: e.pos } : {}),
      });
      const verdict = get().quiz.last?.verdict ?? 'wrong';
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(advance, FEEDBACK_MS[verdict]);
    },
  };
});
