import { describe, expect, it } from 'vitest';
import { hzToMidiFloat, midiToHz } from '../music/note';
import { NoteStabilizer, type StableEvent } from './NoteStabilizer';
import { PitchTracker } from './PitchTracker';
import { windowSizeFor } from './AudioInput';

/** Feed (t, midiFloat|null) frames at 60 fps. */
function run(st: NoteStabilizer, frames: Array<number | null>, start = 0): StableEvent[] {
  return frames.flatMap((m, i) => st.push(start + i * 16.7, m));
}
const repeat = <T,>(v: T, n: number): T[] => Array.from({ length: n }, () => v);

describe('NoteStabilizer', () => {
  it('emits note-on only after the hold time', () => {
    const st = new NoteStabilizer({ holdMs: 80, releaseMs: 150, hysteresis: 0.2 });
    const ev = run(st, repeat(40.05, 10));
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ type: 'on', midi: 40 });
    expect(ev[0]!.t).toBeGreaterThanOrEqual(80);
  });

  it('ignores short blips and does not flicker on a slightly sharp note', () => {
    const st = new NoteStabilizer({ holdMs: 80, releaseMs: 150, hysteresis: 0.2 });
    const frames = [...repeat(40, 8), 41, 40, ...repeat(40.62, 10), ...repeat(40, 5)];
    const ev = run(st, frames);
    expect(ev.filter((e) => e.type === 'on')).toHaveLength(1);
  });

  it('a ringing note does not re-trigger; a change does', () => {
    const st = new NoteStabilizer({ holdMs: 80, releaseMs: 150, hysteresis: 0.2 });
    const ev = run(st, [...repeat(40, 60), ...repeat(43, 10)]);
    expect(ev.map((e) => (e.type === 'on' ? e.midi : 'off'))).toEqual([40, 43]);
  });

  it('releases after silence and can re-trigger the same note', () => {
    const st = new NoteStabilizer({ holdMs: 80, releaseMs: 150, hysteresis: 0.2 });
    const ev = run(st, [...repeat(40, 10), ...repeat(null, 12), ...repeat(40, 10)]);
    expect(ev.map((e) => e.type)).toEqual(['on', 'off', 'on']);
  });
});

/** Bass-like test tone: sawtooth-ish with a weak fundamental (the hard case for octave errors). */
function bassTone(hz: number, sampleRate: number, length: number, fundamentalGain = 0.4): Float32Array {
  const out = new Float32Array(length);
  for (let h = 1; h <= 8; h++) {
    const amp = (h === 1 ? fundamentalGain : 1) / h;
    for (let i = 0; i < length; i++) out[i]! += amp * Math.sin((2 * Math.PI * hz * h * i) / sampleRate);
  }
  for (let i = 0; i < length; i++) out[i]! *= 0.3;
  return out;
}

describe('PitchTracker', () => {
  const sr = 48000;
  const size = windowSizeFor(sr);

  it('uses a ≥4096 window at 48 kHz', () => {
    expect(size).toBeGreaterThanOrEqual(4096);
  });

  it.each([
    ['E1 open', 28],
    ['A1 open', 33],
    ['D2 open', 38],
    ['G2 open', 43],
    ['G3 (G string 12th)', 55],
  ])('detects %s', (_label, midi) => {
    const tracker = new PitchTracker(size);
    const { hz, clarity } = tracker.analyse(bassTone(midiToHz(midi), sr, size), sr);
    expect(hz).not.toBeNull();
    expect(Math.round(hzToMidiFloat(hz!))).toBe(midi);
    expect(clarity).toBeGreaterThan(0.85);
  });

  it('reports silence', () => {
    const tracker = new PitchTracker(size);
    expect(tracker.analyse(new Float32Array(size), sr).hz).toBeNull();
  });
});
