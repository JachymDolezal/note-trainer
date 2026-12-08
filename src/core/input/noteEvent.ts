import type { FretPos } from '../music/fretboard';
import type { Midi } from '../music/note';

/**
 * Where a note came from. Every input (mic, clicking the fretboard, later Web MIDI or
 * on-screen note buttons) produces the same NoteEvent, so game logic never cares which.
 */
export type NoteSource = 'mic' | 'click';

export type NoteEvent =
  | {
      type: 'on';
      midi: Midi;
      /** Exact position when the source knows it (a click does, the mic doesn't). */
      pos?: FretPos;
      source: NoteSource;
      t: number;
    }
  | { type: 'off'; source: NoteSource; t: number };
