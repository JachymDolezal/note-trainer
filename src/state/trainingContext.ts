import { useMemo } from 'react';
import { areaPitches, clipArea, type TrainingArea } from '../core/music/area';
import { getInstrument, type Instrument } from '../core/music/instrument';
import type { Midi } from '../core/music/note';
import { getPreset, type Preset } from '../core/music/presets';
import { createSpeller, type Speller } from '../core/music/scale';
import type { Tuning } from '../core/music/tuning';
import { useSettings, type Settings } from './settingsStore';

/** Everything derived from the settings that game logic and UI need about "where we train". */
export interface TrainingContext {
  instrument: Instrument;
  /** Same as instrument.tuning. */
  tuning: Tuning;
  fretCount: number;
  preset: Preset;
  /** Preset area clipped to the visible fret count. */
  area: TrainingArea;
  speller: Speller;
  /** Quiz target pool. */
  pitches: Midi[];
}

type ContextInput = Pick<Settings, 'instrumentId' | 'presetId' | 'fretCount'>;

let cacheKey = '';
let cache: TrainingContext | null = null;

export function buildTrainingContext(s: ContextInput): TrainingContext {
  const key = `${s.instrumentId}|${s.presetId}|${s.fretCount}`;
  if (cache && key === cacheKey) return cache;
  const instrument = getInstrument(s.instrumentId);
  const { tuning } = instrument;
  const preset = getPreset(s.presetId);
  const area = clipArea(preset.area, s.fretCount);
  cache = {
    instrument,
    tuning,
    fretCount: s.fretCount,
    preset,
    area,
    speller: createSpeller(area.key, area.scale),
    pitches: areaPitches(area, tuning, s.fretCount),
  };
  cacheKey = key;
  return cache;
}

/** Non-React access (stores, bridge). */
export const currentTrainingContext = (): TrainingContext => buildTrainingContext(useSettings.getState());

export function useTrainingContext(): TrainingContext {
  const instrumentId = useSettings((s) => s.instrumentId);
  const presetId = useSettings((s) => s.presetId);
  const fretCount = useSettings((s) => s.fretCount);
  return useMemo(() => buildTrainingContext({ instrumentId, presetId, fretCount }), [instrumentId, presetId, fretCount]);
}
