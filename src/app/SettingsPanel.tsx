import type { ReactNode } from 'react';
import type { Hints } from '../core/quiz/types';
import { useSettings } from '../state/settingsStore';

const HINTS: Array<[keyof Hints, string, string]> = [
  ['letter', 'Note name', 'Show the target letter + octave'],
  ['staff', 'Notation', 'Show the target on the staff'],
  ['autoPlaySound', 'Play sound automatically', 'Play the target when it appears'],
  ['positions', 'Show where it is', 'Mark the target on the fretboard (learning aid)'],
];

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const s = useSettings();

  return (
    <aside className="settings" aria-label="Settings">
      <div className="settings__head">
        <h2>Settings</h2>
        <button className="btn btn--ghost" onClick={onClose} aria-label="Close settings">
          ✕
        </button>
      </div>

      <Group title="Find the note: hints">
        {HINTS.map(([key, label, help]) => (
          <Toggle key={key} label={label} help={help} checked={s.hints[key]} onChange={(v) => s.setHint(key, v)} />
        ))}
        <label className="field">
          <span>Right note, wrong octave</span>
          <select
            className="select"
            value={s.nearMissPolicy}
            onChange={(e) => s.update({ nearMissPolicy: e.target.value as typeof s.nearMissPolicy })}
          >
            <option value="near">Show yellow, no point</option>
            <option value="correct">Count as correct</option>
          </select>
        </label>
      </Group>

      <Group title="Fretboard">
        <Toggle label="Note names on every fret" checked={s.showNoteLabels} onChange={(v) => s.update({ showNoteLabels: v })} />
        <Toggle
          label="Show scale notes"
          help="For scale presets: dots for scale tones, ring for the root"
          checked={s.showScaleOverlay}
          onChange={(v) => s.update({ showScaleOverlay: v })}
        />
        <Toggle label="Clicking a fret plays it" checked={s.clickPlaysSound} onChange={(v) => s.update({ clickPlaysSound: v })} />
        <label className="field">
          <span>Frets</span>
          <select
            className="select"
            value={s.fretCount}
            onChange={(e) => s.update({ fretCount: Number(e.target.value) as 12 | 24 })}
          >
            <option value={12}>12</option>
            <option value={24}>24</option>
          </select>
        </label>
      </Group>

      <Group title="Pitch detection">
        <Range
          label="Noise gate"
          value={s.detection.gateDb}
          min={-90}
          max={-10}
          step={1}
          format={(v) => `${v} dB`}
          help="Raise it if noise triggers notes; lower it if soft notes are missed. Watch the meter's marker."
          onChange={(v) => s.setDetection({ gateDb: v })}
        />
        <Range
          label="Min clarity"
          value={s.detection.minClarity}
          min={0.5}
          max={0.99}
          step={0.01}
          format={(v) => v.toFixed(2)}
          help="Higher = fewer false notes, but may miss some"
          onChange={(v) => s.setDetection({ minClarity: v })}
        />
        <Range
          label="Hold time"
          value={s.detection.holdMs}
          min={30}
          max={250}
          step={10}
          format={(v) => `${v} ms`}
          help="How long a pitch must hold steady before it counts"
          onChange={(v) => s.setDetection({ holdMs: v })}
        />
        <Toggle
          label="Ignore mic while the app plays a sound"
          help="Turn off if you use headphones"
          checked={s.detection.suppressDuringPlayback}
          onChange={(v) => s.setDetection({ suppressDuringPlayback: v })}
        />
      </Group>

      <button className="btn btn--ghost" onClick={s.reset}>
        Reset to defaults
      </button>
    </aside>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="settings__group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

function Toggle({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
    </label>
  );
}

function Range(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  help?: string;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="field field--range">
      <span>
        {props.label} <b>{props.format(props.value)}</b>
      </span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      {props.help && <small>{props.help}</small>}
    </label>
  );
}
