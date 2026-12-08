import { useEffect } from 'react';
import { INSTRUMENTS, getInstrument } from '../core/music/instrument';
import { PRESETS, type PresetGroup } from '../core/music/presets';
import { useSession, type Mode } from '../state/sessionStore';
import { useSettings } from '../state/settingsStore';

const GROUPS: PresetGroup[] = ['Neck positions', 'Scales'];

export function TopBar({ onToggleSettings }: { onToggleSettings: () => void }) {
  const mode = useSession((s) => s.mode);
  const setMode = useSession((s) => s.setMode);
  const startQuiz = useSession((s) => s.startQuiz);
  const presetId = useSettings((s) => s.presetId);
  const instrumentId = useSettings((s) => s.instrumentId);
  const update = useSettings((s) => s.update);
  const title = `${getInstrument(instrumentId).name} Note Trainer`;

  useEffect(() => {
    document.title = title;
  }, [title]);

  const modes: Array<[Mode, string]> = [
    ['free', 'Free play'],
    ['quiz', 'Find the note'],
  ];

  return (
    <header className="topbar">
      <h1 className="topbar__title">{title}</h1>
      <select
        className="select topbar__instrument"
        value={instrumentId}
        onChange={(e) => update({ instrumentId: e.target.value })}
        aria-label="Instrument"
      >
        {INSTRUMENTS.map((i) => (
          <option key={i.id} value={i.id}>
            {i.label}
          </option>
        ))}
      </select>
      <div className="segmented" role="tablist" aria-label="Mode">
        {modes.map(([m, label]) => (
          <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => setMode(m)}>
            {label}
          </button>
        ))}
      </div>
      {mode === 'quiz' && (
        <button className="btn btn--ghost" onClick={startQuiz} title="Reset score and start again">
          ↻ Restart
        </button>
      )}
      <select className="select topbar__preset" value={presetId} onChange={(e) => update({ presetId: e.target.value })} aria-label="Training area">
        {GROUPS.map((g) => (
          <optgroup key={g} label={g}>
            {PRESETS.filter((p) => p.group === g).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <button className="btn btn--ghost" onClick={onToggleSettings} aria-label="Settings">
        ⚙ Settings
      </button>
    </header>
  );
}

export function ScoreBar() {
  const mode = useSession((s) => s.mode);
  const stats = useSession((s) => s.quiz.stats);
  if (mode !== 'quiz') return null;
  const accuracy = stats.attempts ? Math.round((stats.correct / stats.attempts) * 100) : null;
  const avg = stats.attempts ? stats.totalReactionMs / stats.attempts / 1000 : null;
  return (
    <div className="scorebar">
      <Stat label="Score" value={stats.score} big />
      <Stat label="Streak" value={stats.streak} />
      <Stat label="Best" value={stats.bestStreak} />
      <Stat label="Accuracy" value={accuracy === null ? '–' : `${accuracy}%`} />
      <Stat label="Avg time" value={avg === null ? '–' : `${avg.toFixed(2)} s`} />
      <Stat label="✓ / ≈ / ✗" value={`${stats.correct} / ${stats.near} / ${stats.wrong}`} />
    </div>
  );
}

function Stat({ label, value, big }: { label: string; value: string | number; big?: boolean }) {
  return (
    <div className={`stat${big ? ' stat--big' : ''}`}>
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
    </div>
  );
}
