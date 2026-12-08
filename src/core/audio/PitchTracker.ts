import { PitchDetector } from 'pitchy';

export interface RawPitch {
  /** Detected fundamental in Hz, or null if pitchy found nothing. */
  hz: number | null;
  /** 0..1, how periodic the signal is (pitchy "clarity"). */
  clarity: number;
  /** RMS level in dBFS (-Infinity for silence). */
  db: number;
}

/** McLeod pitch method (pitchy) over a time-domain buffer. Framework- and source-agnostic. */
export class PitchTracker {
  private detector: PitchDetector<Float32Array>;
  private buffer: Float32Array<ArrayBuffer>;

  constructor(readonly windowSize: number) {
    this.detector = PitchDetector.forFloat32Array(windowSize);
    this.detector.minVolumeDecibels = -100; // we gate ourselves, on RMS
    this.buffer = new Float32Array(windowSize);
  }

  /** Analyse samples already in a buffer (used by tests and offline analysis). */
  analyse(samples: Float32Array, sampleRate: number): RawPitch {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i] as number;
      sum += s * s;
    }
    const rms = Math.sqrt(sum / samples.length);
    const db = rms > 0 ? 20 * Math.log10(rms) : -Infinity;
    if (rms === 0) return { hz: null, clarity: 0, db };
    const [hz, clarity] = this.detector.findPitch(samples, sampleRate);
    return { hz: hz > 0 ? hz : null, clarity, db };
  }

  /** Pull the latest window from an AnalyserNode and analyse it. */
  read(analyser: AnalyserNode, sampleRate: number): RawPitch {
    analyser.getFloatTimeDomainData(this.buffer);
    return this.analyse(this.buffer, sampleRate);
  }
}
