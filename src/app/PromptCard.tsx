import { formatSpelling } from '../core/music/note';
import { useSession } from '../state/sessionStore';
import { useSettings } from '../state/settingsStore';
import { useTrainingContext } from '../state/trainingContext';
import { NoteName } from '../ui/NoteName';
import { Staff } from '../ui/staff/Staff';

/** Left card: in free play shows what you played; in the quiz shows the target via enabled hints. */
export function PromptCard() {
  const mode = useSession((s) => s.mode);
  return mode === 'free' ? <PlayedCard /> : <TargetCard />;
}

function PlayedCard() {
  const lastNote = useSession((s) => s.lastNote);
  const { speller, instrument } = useTrainingContext();
  const spelling = lastNote ? speller(lastNote.midi) : null;
  return (
    <section className={`card prompt${lastNote && !lastNote.sounding ? ' is-faded' : ''}`}>
      <div className="prompt__label">{lastNote ? 'You played' : 'Play any note'}</div>
      <div className="prompt__body">
        <NoteName spelling={spelling} />
        <Staff spelling={spelling} clef={instrument.clef} octaveShift={instrument.notationOctaveShift} />
      </div>
    </section>
  );
}

function TargetCard() {
  const quiz = useSession((s) => s.quiz);
  const notice = useSession((s) => s.notice);
  const playTarget = useSession((s) => s.playTarget);
  const skip = useSession((s) => s.skip);
  const hints = useSettings((s) => s.hints);
  const { speller, instrument } = useTrainingContext();

  if (notice) return <section className="card prompt"><p className="error">{notice}</p></section>;
  const target = quiz.phase === 'feedback' ? quiz.last?.target : quiz.target;
  if (!target) return <section className="card prompt" />;

  const last = quiz.phase === 'feedback' ? quiz.last : null;
  const reveal = !!last; // after answering, show everything
  const nothingVisible = !hints.letter && !hints.staff;

  return (
    <section className={`card prompt${last ? ` is-${last.verdict}` : ''}`}>
      <div className="prompt__label">Find this note</div>
      <div className="prompt__body">
        {(hints.letter || reveal) && <NoteName spelling={target.spelling} />}
        {(hints.staff || reveal) && (
          <Staff spelling={target.spelling} clef={instrument.clef} octaveShift={instrument.notationOctaveShift} />
        )}
        {nothingVisible && !reveal && <span className="prompt__mystery">?</span>}
      </div>
      <div className="prompt__actions">
        <button className="btn" onClick={playTarget} title="Play the target note (Space)">
          🔊 Hear it
        </button>
        <button className="btn btn--ghost" onClick={skip} title="Skip to the next note (N)">
          Skip ⏭
        </button>
      </div>
      <div className="prompt__feedback" aria-live="polite">
        {last?.verdict === 'correct' && <span className="good">✓ Correct · {(last.reactionMs / 1000).toFixed(2)} s</span>}
        {last?.verdict === 'near' && (
          <span className="near">
            ≈ Right note, wrong octave — you played {formatSpelling(speller(last.playedMidi), true)}
          </span>
        )}
        {last?.verdict === 'wrong' && (
          <span className="bad">✗ You played {formatSpelling(speller(last.playedMidi), true)}</span>
        )}
      </div>
    </section>
  );
}
