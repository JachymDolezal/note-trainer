import { accidentalSymbol, type Spelling } from '../core/music/note';

interface Props {
  spelling: Spelling | null;
  showOctave?: boolean;
  size?: 'md' | 'xl';
}

/** Big note name, e.g. B♭ with a small octave number. */
export function NoteName({ spelling, showOctave = true, size = 'xl' }: Props) {
  if (!spelling) return <span className={`note-name note-name--${size} note-name--empty`}>–</span>;
  return (
    <span className={`note-name note-name--${size}`}>
      {spelling.letter}
      {spelling.acc !== 0 && <span className="note-name__acc">{accidentalSymbol(spelling.acc)}</span>}
      {showOctave && <sub className="note-name__oct">{spelling.octave}</sub>}
    </span>
  );
}
