export interface AudioInput {
  stream: MediaStream;
  analyser: AnalyserNode;
  /** Label of the device actually opened. */
  deviceLabel: string;
  /** Change the lowpass cutoff (it depends on the instrument's range). */
  setLowpass(hz: number): void;
  close(): void;
}

export async function listInputDevices(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === 'audioinput');
}

/** Analysis window: ≥ ~85 ms so low E (41 Hz) fits several periods. 4096 @ 44.1/48 kHz. */
export function windowSizeFor(sampleRate: number): number {
  const wanted = sampleRate * 0.085;
  let size = 2048;
  while (size < wanted) size *= 2;
  return Math.min(size, 32768);
}

async function getStream(deviceId: string | null): Promise<MediaStream> {
  // Browsers enable these by default and they wreck pitch detection.
  const base: MediaTrackConstraints = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  if (deviceId) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: { ...base, deviceId: { exact: deviceId } } });
    } catch (err) {
      // Saved device unplugged → fall back to the default input.
      if (!(err instanceof DOMException && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError'))) {
        throw err;
      }
    }
  }
  return navigator.mediaDevices.getUserMedia({ audio: base });
}

/**
 * Opens the mic/interface and builds: source → highpass(30 Hz) → lowpass → analyser.
 * The lowpass (900 Hz for bass) weakens upper harmonics, which reduces octave-up detection errors.
 */
export async function openAudioInput(ctx: AudioContext, deviceId: string | null, lowpassHz = 900): Promise<AudioInput> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone access is not available (needs https or localhost).');
  }
  const stream = await getStream(deviceId);
  const source = ctx.createMediaStreamSource(stream);

  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 30;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = lowpassHz;
  lowpass.Q.value = 0.707;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = windowSizeFor(ctx.sampleRate);
  analyser.smoothingTimeConstant = 0;

  source.connect(highpass).connect(lowpass).connect(analyser);

  return {
    stream,
    analyser,
    deviceLabel: stream.getAudioTracks()[0]?.label ?? 'Unknown input',
    setLowpass(hz) {
      lowpass.frequency.setTargetAtTime(hz, ctx.currentTime, 0.02);
    },
    close() {
      source.disconnect();
      highpass.disconnect();
      lowpass.disconnect();
      analyser.disconnect();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
