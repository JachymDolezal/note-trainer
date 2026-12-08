import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_DETECTION } from '../core/audio/AudioEngine';
import { DEFAULT_INSTRUMENT_ID } from '../core/music/instrument';
import { DEFAULT_PRESET_ID } from '../core/music/presets';
import type { Hints, NearMissPolicy } from '../core/quiz/types';

export interface DetectionSettings {
  gateDb: number;
  minClarity: number;
  holdMs: number;
  suppressDuringPlayback: boolean;
}

export interface Settings {
  instrumentId: string;
  fretCount: 12 | 24;
  presetId: string;
  hints: Hints;
  /** Show the note name on every fret (learning on, testing off). */
  showNoteLabels: boolean;
  /** Show the preset's scale notes (root highlighted) on the fretboard. */
  showScaleOverlay: boolean;
  nearMissPolicy: NearMissPolicy;
  /** Clicking the fretboard plays the note (free play). */
  clickPlaysSound: boolean;
  inputDeviceId: string | null;
  detection: DetectionSettings;
}

interface SettingsActions {
  update: (patch: Partial<Settings>) => void;
  setHint: (key: keyof Hints, value: boolean) => void;
  setDetection: (patch: Partial<DetectionSettings>) => void;
  reset: () => void;
}

export const DEFAULT_SETTINGS: Settings = {
  instrumentId: DEFAULT_INSTRUMENT_ID,
  fretCount: 12,
  presetId: DEFAULT_PRESET_ID,
  hints: { letter: true, staff: true, autoPlaySound: false, positions: false },
  showNoteLabels: false,
  showScaleOverlay: true,
  nearMissPolicy: 'near',
  clickPlaysSound: true,
  inputDeviceId: null,
  detection: {
    gateDb: DEFAULT_DETECTION.gateDb,
    minClarity: DEFAULT_DETECTION.minClarity,
    holdMs: DEFAULT_DETECTION.holdMs,
    suppressDuringPlayback: DEFAULT_DETECTION.suppressDuringPlayback,
  },
};

export const useSettings = create<Settings & SettingsActions>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
      setHint: (key, value) => set((s) => ({ hints: { ...s.hints, [key]: value } })),
      setDetection: (patch) => set((s) => ({ detection: { ...s.detection, ...patch } })),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'bnt.settings',
      version: 2,
      // v1 → v2: `tuningId` (bass only) became `instrumentId`; the merge below fills in the default.
      migrate: (persisted, version) => {
        const p = { ...(persisted as Record<string, unknown>) };
        if (version < 2) delete p.tuningId;
        return p as unknown as Settings & SettingsActions;
      },
      // Deep-merge nested objects so settings added in later versions get their defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Settings>;
        return {
          ...current,
          ...p,
          hints: { ...current.hints, ...p.hints },
          detection: { ...current.detection, ...p.detection },
        };
      },
    },
  ),
);
