import { areaPositions, isInArea, isInRegion } from '../core/music/area';
import { allPositions, midiAt, positionsOf, posKey, type FretPos } from '../core/music/fretboard';
import { formatSpelling, pitchClass, type Midi } from '../core/music/note';
import { scaleNotes } from '../core/music/scale';
import type { QuizState } from '../core/quiz/quizMachine';
import type { Hints } from '../core/quiz/types';
import type { LastNote, Mode } from '../state/sessionStore';
import type { TrainingContext } from '../state/trainingContext';
import type { Marker, MarkerKind } from '../ui/fretboard/Fretboard';

export interface MarkerInput {
  mode: Mode;
  ctx: TrainingContext;
  showNoteLabels: boolean;
  showScaleOverlay: boolean;
  hints: Hints;
  lastNote: LastNote | null;
  quiz: QuizState;
}

/**
 * Pure view-model: decides what the fretboard shows for the current mode/state.
 * New modes (heatmap, name-the-fret…) add layers here; the Fretboard component never changes.
 */
export function buildMarkers(input: MarkerInput): Marker[] {
  const { ctx, mode, quiz, hints } = input;
  const name = (m: Midi) => formatSpelling(ctx.speller(m));
  const out: Marker[] = [];

  // Layer 1: background (scale overlay and/or note labels), one marker per position.
  const background = new Map<string, Marker>();
  if (input.showNoteLabels) {
    for (const pos of allPositions(ctx.tuning, ctx.fretCount)) {
      background.set(posKey(pos), {
        pos,
        kind: 'label',
        label: name(midiAt(ctx.tuning, pos)),
        dim: !isInArea(pos, ctx.area, ctx.tuning),
      });
    }
  }
  if (input.showScaleOverlay && ctx.area.key && ctx.area.scale) {
    const rootPc = scaleNotes(ctx.area.key, ctx.area.scale).find((n) => n.isRoot)?.pc;
    for (const pos of areaPositions(ctx.area, ctx.tuning, ctx.fretCount)) {
      const m = midiAt(ctx.tuning, pos);
      const marker: Marker = { pos, kind: pitchClass(m) === rootPc ? 'root' : 'scale' };
      if (input.showNoteLabels) marker.label = name(m);
      background.set(posKey(pos), marker);
    }
  }
  out.push(...background.values());

  // Positions where a played pitch is shown: the exact one if known, else every match.
  const playedAt = (midi: Midi, pos: FretPos | undefined, preferArea: boolean) => {
    if (pos) return [pos];
    const all = positionsOf(midi, ctx.tuning, ctx.fretCount);
    if (!preferArea) return all;
    const inside = all.filter((p) => isInRegion(p, ctx.area));
    return inside.length ? inside : all;
  };
  const push = (positions: FretPos[], kind: MarkerKind, label: string, dimAll = false) => {
    for (const pos of positions) out.push({ pos, kind, label, dim: dimAll || !isInRegion(pos, ctx.area) });
  };

  if (mode === 'free') {
    const n = input.lastNote;
    if (n) push(playedAt(n.midi, n.pos, false), 'played', name(n.midi), !n.sounding);
    return out;
  }

  // Quiz.
  const target = quiz.target;
  if (quiz.phase === 'awaiting' && target && hints.positions) {
    push(playedAt(target.midi, undefined, true), 'target', formatSpelling(target.spelling));
  }
  if (quiz.phase === 'feedback' && quiz.last) {
    const { verdict, playedMidi, playedPos, target: t } = quiz.last;
    if (verdict !== 'correct') push(playedAt(t.midi, undefined, true), 'target', formatSpelling(t.spelling));
    push(playedAt(playedMidi, playedPos, true), verdict, name(playedMidi));
  }
  return out;
}
