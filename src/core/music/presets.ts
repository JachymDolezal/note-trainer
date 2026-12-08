import type { TrainingArea } from './area';

export type PresetGroup = 'Neck positions' | 'Scales';

export interface Preset {
  id: string;
  name: string;
  group: PresetGroup;
  area: TrainingArea;
}

/** Built-in presets, following the README's suggested progression. Data only; they cover every string, so they work for any instrument. */
export const PRESETS: readonly Preset[] = [
  {
    id: 'open-0-3-naturals',
    name: 'Open strings + frets 0–3 (naturals)',
    group: 'Neck positions',
    area: { fretMin: 0, fretMax: 3, naturalsOnly: true },
  },
  { id: 'frets-0-5', name: 'Frets 0–5', group: 'Neck positions', area: { fretMin: 0, fretMax: 5 } },
  { id: 'frets-5-7', name: 'Frets 5–7', group: 'Neck positions', area: { fretMin: 5, fretMax: 7 } },
  { id: 'frets-7-12', name: 'Frets 7–12', group: 'Neck positions', area: { fretMin: 7, fretMax: 12 } },
  { id: 'whole-neck', name: 'Whole neck', group: 'Neck positions', area: { fretMin: 0, fretMax: 24 } },
  {
    id: 'c-major-0-5',
    name: 'C major · frets 0–5',
    group: 'Scales',
    area: { fretMin: 0, fretMax: 5, key: { letter: 'C', acc: 0 }, scale: 'major' },
  },
  {
    id: 'g-major-0-5',
    name: 'G major · frets 0–5',
    group: 'Scales',
    area: { fretMin: 0, fretMax: 5, key: { letter: 'G', acc: 0 }, scale: 'major' },
  },
  {
    id: 'f-major-0-5',
    name: 'F major · frets 0–5',
    group: 'Scales',
    area: { fretMin: 0, fretMax: 5, key: { letter: 'F', acc: 0 }, scale: 'major' },
  },
  {
    id: 'e-minor-pent-0-3',
    name: 'E minor pentatonic · frets 0–3',
    group: 'Scales',
    area: { fretMin: 0, fretMax: 3, key: { letter: 'E', acc: 0 }, scale: 'minorPentatonic' },
  },
  {
    id: 'a-minor-pent-5-8',
    name: 'A minor pentatonic · frets 5–8',
    group: 'Scales',
    area: { fretMin: 5, fretMax: 8, key: { letter: 'A', acc: 0 }, scale: 'minorPentatonic' },
  },
  {
    id: 'a-blues-5-8',
    name: 'A blues · frets 5–8',
    group: 'Scales',
    area: { fretMin: 5, fretMax: 8, key: { letter: 'A', acc: 0 }, scale: 'blues' },
  },
  {
    id: 'd-dorian-3-7',
    name: 'D dorian · frets 3–7',
    group: 'Scales',
    area: { fretMin: 3, fretMax: 7, key: { letter: 'D', acc: 0 }, scale: 'dorian' },
  },
];

export const DEFAULT_PRESET_ID = 'open-0-3-naturals';

export function getPreset(id: string): Preset {
  return PRESETS.find((p) => p.id === id) ?? (PRESETS[0] as Preset);
}
