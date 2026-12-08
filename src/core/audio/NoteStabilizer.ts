import type { Midi } from '../music/note';

export interface StabilizerConfig {
  /** A new pitch must hold this long before it becomes a note-on. */
  holdMs: number;
  /** No valid pitch for this long → note-off. */
  releaseMs: number;
  /** Extra tolerance (in semitones, beyond ±0.5) before leaving the current note. Stops flicker. */
  hysteresis: number;
}

export const DEFAULT_STABILIZER: StabilizerConfig = { holdMs: 80, releaseMs: 150, hysteresis: 0.2 };

export type StableEvent = { type: 'on'; midi: Midi; t: number } | { type: 'off'; t: number };

/**
 * Turns a stream of per-frame pitch estimates (fractional MIDI or null for "no pitch")
 * into discrete note-on / note-off events. Pure and clock-agnostic: pass timestamps in ms.
 *
 * A still-ringing note never re-triggers; a new note-on needs a pitch change or a release first.
 */
export class NoteStabilizer {
  private current: Midi | null = null;
  private lastValidT = -Infinity;
  private candidate: Midi | null = null;
  private candidateSince = 0;
  private candidateLastSeen = -Infinity;

  constructor(private config: StabilizerConfig = DEFAULT_STABILIZER) {}

  setConfig(config: Partial<StabilizerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  get sounding(): Midi | null {
    return this.current;
  }

  reset(): void {
    this.current = null;
    this.candidate = null;
    this.lastValidT = -Infinity;
    this.candidateLastSeen = -Infinity;
  }

  push(t: number, midiFloat: number | null): StableEvent[] {
    const { holdMs, releaseMs, hysteresis } = this.config;
    const events: StableEvent[] = [];

    if (midiFloat === null) {
      if (this.candidate !== null && t - this.candidateLastSeen > releaseMs) this.candidate = null;
      if (this.current !== null && t - this.lastValidT >= releaseMs) {
        this.current = null;
        events.push({ type: 'off', t });
      }
      return events;
    }

    let m = Math.round(midiFloat);
    if (this.current !== null && Math.abs(midiFloat - this.current) <= 0.5 + hysteresis) m = this.current;

    if (m === this.current) {
      this.lastValidT = t;
      this.candidate = null;
      return events;
    }

    if (this.candidate !== m || t - this.candidateLastSeen > releaseMs) {
      this.candidate = m;
      this.candidateSince = t;
    }
    this.candidateLastSeen = t;

    if (t - this.candidateSince >= holdMs) {
      this.current = m;
      this.lastValidT = t;
      this.candidate = null;
      events.push({ type: 'on', midi: m, t });
    }
    return events;
  }
}
