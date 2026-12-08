import { useSyncExternalStore } from 'react';
import { AudioEngine } from '../core/audio/AudioEngine';

/** The single app-wide audio engine. */
export const audioEngine = new AudioEngine();

export function useEngineStatus() {
  const status = useSyncExternalStore(audioEngine.statusChanged.on, audioEngine.getStatus);
  const error = useSyncExternalStore(audioEngine.statusChanged.on, audioEngine.getError);
  const deviceLabel = useSyncExternalStore(audioEngine.statusChanged.on, audioEngine.getDeviceLabel);
  return { status, error, deviceLabel };
}

/** Latest live frame (~60 Hz). Only use in small leaf components like meters. */
export function useLiveFrame() {
  return useSyncExternalStore(audioEngine.frames.on, audioEngine.getLastFrame);
}
