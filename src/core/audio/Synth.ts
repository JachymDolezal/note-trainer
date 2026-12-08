import { midiToHz, type Midi } from '../music/note';

/**
 * Plucked-bass-ish reference tone. Laptop speakers can't reproduce 41 Hz, so the tone is
 * harmonically rich (saw + square) — the ear infers the missing fundamental from the harmonics.
 */
export class Synth {
  constructor(private ctx: AudioContext) {}

  play(midi: Midi, durationMs: number, a4?: number): void {
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.01;
    const dur = durationMs / 1000;
    const hz = midiToHz(midi, a4);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(0.35, t0 + 0.008);
    out.gain.exponentialRampToValueAtTime(0.12, t0 + 0.25);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(Math.min(hz * 24, 4000), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(hz * 4, 300), t0 + dur * 0.6);

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = hz;
    const square = ctx.createOscillator();
    square.type = 'square';
    square.frequency.value = hz;
    const squareGain = ctx.createGain();
    squareGain.gain.value = 0.4;

    saw.connect(filter);
    square.connect(squareGain).connect(filter);
    filter.connect(out).connect(ctx.destination);

    for (const osc of [saw, square]) {
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }
    saw.onended = () => out.disconnect();
  }
}
