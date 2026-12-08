import { DEFAULT_A4_HZ, hzToMidiFloat, type Midi } from '../music/note';
import type { NoteEvent } from '../input/noteEvent';
import { Emitter } from '../util/emitter';
import { openAudioInput, type AudioInput } from './AudioInput';
import { NoteStabilizer } from './NoteStabilizer';
import { PitchTracker } from './PitchTracker';
import { Synth } from './Synth';

export interface DetectionConfig {
  /** Noise gate, RMS dBFS. */
  gateDb: number;
  /** Minimum pitchy clarity (0..1). */
  minClarity: number;
  holdMs: number;
  releaseMs: number;
  /** Accepted fundamental range. Defaults fit bass; the instrument overrides them (see instrument.ts). */
  minHz: number;
  maxHz: number;
  /** Input lowpass cutoff, Hz. */
  lowpassHz: number;
  a4Hz: number;
  /** Ignore the mic while the app plays a sound (off when using headphones). */
  suppressDuringPlayback: boolean;
  /** After the app plays a sound, keep ignoring the mic this long (room echo / speaker decay). */
  playbackTailMs: number;
}

export const DEFAULT_DETECTION: DetectionConfig = {
  gateDb: -50,
  minClarity: 0.88,
  holdMs: 80,
  releaseMs: 150,
  minHz: 35,
  maxHz: 420,
  lowpassHz: 900,
  a4Hz: DEFAULT_A4_HZ,
  suppressDuringPlayback: true,
  playbackTailMs: 250,
};

/** Per-frame live data for meters/tuner. Emitted ~60×/s — don't push it into React state wholesale. */
export interface LiveFrame {
  t: number;
  db: number;
  hz: number | null;
  clarity: number;
  /** Fractional MIDI when the frame passed all gates, else null. */
  midiFloat: number | null;
  /** True while the app's own sound is playing and the mic is ignored. */
  suppressed: boolean;
}

export type EngineStatus = 'idle' | 'starting' | 'listening' | 'error';

/**
 * Owns the AudioContext: mic input → pitch tracking → stabilised NoteEvents, plus the reference
 * synth. Framework-agnostic; React talks to it through hooks in src/state/audio.ts.
 */
export class AudioEngine {
  readonly frames = new Emitter<LiveFrame>();
  readonly notes = new Emitter<NoteEvent>();
  readonly statusChanged = new Emitter<void>();

  private ctx: AudioContext | null = null;
  private input: AudioInput | null = null;
  private tracker: PitchTracker | null = null;
  private synth: Synth | null = null;
  private stabilizer = new NoteStabilizer();
  private config: DetectionConfig = DEFAULT_DETECTION;
  private raf = 0;
  private suppressUntil = 0;
  private startToken = 0;

  private status: EngineStatus = 'idle';
  private error: string | null = null;
  private deviceLabel: string | null = null;
  private lastFrame: LiveFrame | null = null;

  getStatus = (): EngineStatus => this.status;
  getError = (): string | null => this.error;
  getDeviceLabel = (): string | null => this.deviceLabel;
  getLastFrame = (): LiveFrame | null => this.lastFrame;

  setConfig(partial: Partial<DetectionConfig>): void {
    const prevLowpass = this.config.lowpassHz;
    this.config = { ...this.config, ...partial };
    if (this.config.lowpassHz !== prevLowpass) this.input?.setLowpass(this.config.lowpassHz);
    this.stabilizer.setConfig({ holdMs: this.config.holdMs, releaseMs: this.config.releaseMs });
  }

  /** Must first be called from a user gesture (browser autoplay policy). */
  private context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext({ latencyHint: 'interactive' });
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  async start(deviceId: string | null): Promise<void> {
    const token = ++this.startToken;
    this.teardownInput();
    this.setStatus('starting');
    try {
      const ctx = this.context();
      await ctx.resume();
      const input = await openAudioInput(ctx, deviceId, this.config.lowpassHz);
      if (token !== this.startToken) {
        input.close(); // a newer start/stop happened meanwhile
        return;
      }
      this.input = input;
      this.deviceLabel = input.deviceLabel;
      this.tracker = new PitchTracker(input.analyser.fftSize);
      this.stabilizer.reset();
      this.setStatus('listening');
      this.raf = requestAnimationFrame(this.loop);
    } catch (err) {
      if (token !== this.startToken) return;
      this.error = describeError(err);
      this.setStatus('error');
    }
  }

  stop(): void {
    this.startToken++;
    this.teardownInput();
    this.setStatus('idle');
  }

  /** Play a reference note. The mic is ignored meanwhile so the app can't "hear itself". */
  playNote(midi: Midi, durationMs = 1200): void {
    const ctx = this.context();
    this.synth ??= new Synth(ctx);
    this.synth.play(midi, durationMs, this.config.a4Hz);
    if (!this.config.suppressDuringPlayback) return;
    this.suppressUntil = Math.max(this.suppressUntil, performance.now() + durationMs + this.config.playbackTailMs);
  }

  private loop = (): void => {
    if (!this.input || !this.tracker || !this.ctx) return;
    this.raf = requestAnimationFrame(this.loop);

    const t = performance.now();
    const c = this.config;
    const raw = this.tracker.read(this.input.analyser, this.ctx.sampleRate);
    const suppressed = t < this.suppressUntil;
    const valid =
      !suppressed &&
      raw.hz !== null &&
      raw.db >= c.gateDb &&
      raw.clarity >= c.minClarity &&
      raw.hz >= c.minHz &&
      raw.hz <= c.maxHz;
    const midiFloat = valid && raw.hz !== null ? hzToMidiFloat(raw.hz, c.a4Hz) : null;

    this.lastFrame = { t, db: raw.db, hz: raw.hz, clarity: raw.clarity, midiFloat, suppressed };
    this.frames.emit(this.lastFrame);

    for (const e of this.stabilizer.push(t, midiFloat)) {
      this.notes.emit({ ...e, source: 'mic' });
    }
  };

  private teardownInput(): void {
    cancelAnimationFrame(this.raf);
    if (this.stabilizer.sounding !== null) this.notes.emit({ type: 'off', source: 'mic', t: performance.now() });
    this.stabilizer.reset();
    this.input?.close();
    this.input = null;
    this.tracker = null;
    this.lastFrame = null;
    this.error = null;
  }

  private setStatus(status: EngineStatus): void {
    this.status = status;
    this.statusChanged.emit();
  }
}

function describeError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') return 'Microphone permission was denied.';
    if (err.name === 'NotFoundError') return 'No audio input device found.';
    if (err.name === 'NotReadableError') return 'The audio device is busy or unavailable.';
  }
  return err instanceof Error ? err.message : String(err);
}
