import { useCallback, useEffect, useMemo, useState } from 'react';
import { midiAt, type FretPos } from '../core/music/fretboard';
import { useSession } from '../state/sessionStore';
import { useSettings } from '../state/settingsStore';
import { useTrainingContext } from '../state/trainingContext';
import { Fretboard } from '../ui/fretboard/Fretboard';
import { buildMarkers } from './markers';
import { MicPanel } from './MicPanel';
import { PromptCard } from './PromptCard';
import { SettingsPanel } from './SettingsPanel';
import { ScoreBar, TopBar } from './TopBar';

export function TrainerScreen() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  useKeyboardShortcuts();

  return (
    <div className={`layout${settingsOpen ? ' has-settings' : ''}`}>
      <main className="main">
        <TopBar onToggleSettings={() => setSettingsOpen((o) => !o)} />
        <ScoreBar />
        <div className="panels">
          <PromptCard />
          <MicPanel />
        </div>
        <Board />
        <Legend />
      </main>
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

function Board() {
  const ctx = useTrainingContext();
  const mode = useSession((s) => s.mode);
  const lastNote = useSession((s) => s.lastNote);
  const quiz = useSession((s) => s.quiz);
  const showNoteLabels = useSettings((s) => s.showNoteLabels);
  const showScaleOverlay = useSettings((s) => s.showScaleOverlay);
  const hints = useSettings((s) => s.hints);

  const markers = useMemo(
    () => buildMarkers({ mode, ctx, showNoteLabels, showScaleOverlay, hints, lastNote, quiz }),
    [mode, ctx, showNoteLabels, showScaleOverlay, hints, lastNote, quiz],
  );

  const onPositionClick = useCallback(
    (pos: FretPos) =>
      useSession.getState().handleNote({
        type: 'on',
        midi: midiAt(ctx.tuning, pos),
        pos,
        source: 'click',
        t: performance.now(),
      }),
    [ctx.tuning],
  );

  return (
    <section className="card board">
      <Fretboard
        tuning={ctx.tuning}
        fretCount={ctx.fretCount}
        markers={markers}
        region={ctx.area}
        onPositionClick={onPositionClick}
      />
    </section>
  );
}

function Legend() {
  const mode = useSession((s) => s.mode);
  return (
    <p className="legend muted small">
      {mode === 'free'
        ? 'Play a note (or click a fret). Shaded frets are outside the training area.'
        : 'Play the target anywhere on the neck — exact pitch counts, any string. Space = hear it, N = skip.'}
    </p>
  );
}

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(el.tagName)) return;
      const session = useSession.getState();
      if (session.mode !== 'quiz') return;
      if (e.code === 'Space') {
        e.preventDefault();
        session.playTarget();
      } else if (e.key === 'n' || e.key === 'N') {
        session.skip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
