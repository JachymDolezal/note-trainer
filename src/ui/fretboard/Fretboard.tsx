import { memo, useMemo } from 'react';
import type { FretPos } from '../../core/music/fretboard';
import type { Tuning } from '../../core/music/tuning';
import { DOUBLE_INLAYS, SINGLE_INLAYS, createGeometry } from './geometry';
import './Fretboard.css';

export type MarkerKind =
  | 'label' // faint note name only
  | 'scale'
  | 'root'
  | 'target'
  | 'played'
  | 'correct'
  | 'near'
  | 'wrong';

/** Everything drawn on the board is a marker; modes only decide which markers to pass. */
export interface Marker {
  pos: FretPos;
  kind: MarkerKind;
  label?: string;
  /** Drawn faded (outside the training area, or a note that has stopped ringing). */
  dim?: boolean;
}

export interface Region {
  fretMin: number;
  fretMax: number;
  /** Omitted = all strings. */
  strings?: readonly number[];
}

interface Props {
  tuning: Tuning;
  fretCount: number;
  markers: readonly Marker[];
  /** Cells outside this region are shaded. */
  region?: Region;
  onPositionClick?: (pos: FretPos) => void;
}

const RADIUS: Record<MarkerKind, number> = {
  label: 0,
  scale: 9,
  root: 11,
  target: 15,
  played: 15,
  correct: 16,
  near: 15,
  wrong: 15,
};

function FretboardImpl({ tuning, fretCount, markers, region, onPositionClick }: Props) {
  const stringCount = tuning.strings.length;
  const g = useMemo(() => createGeometry(stringCount, fretCount), [stringCount, fretCount]);
  const frets = useMemo(() => Array.from({ length: fretCount + 1 }, (_, i) => i), [fretCount]);
  const strings = useMemo(() => Array.from({ length: stringCount }, (_, i) => i), [stringCount]);
  const midY = (g.top + g.bottom) / 2;

  return (
    <svg className="fretboard" viewBox={`0 0 ${g.width} ${g.height}`} role="img" aria-label="Fretboard">
      {/* wood */}
      <rect
        className="fb-wood"
        x={g.nutX}
        y={g.top - g.stringGap / 2}
        width={g.fretX(fretCount) - g.nutX}
        height={g.bottom - g.top + g.stringGap}
        rx={4}
      />

      {/* inlays */}
      {frets
        .filter((f) => f > 0 && SINGLE_INLAYS.includes(f))
        .map((f) => (
          <circle key={`in${f}`} className="fb-inlay" cx={g.cellCenter({ string: 0, fret: f }).x} cy={midY} r={6} />
        ))}
      {frets
        .filter((f) => f > 0 && DOUBLE_INLAYS.includes(f))
        .map((f) => {
          const x = g.cellCenter({ string: 0, fret: f }).x;
          return (
            <g key={`in${f}`}>
              <circle className="fb-inlay" cx={x} cy={midY - g.stringGap} r={6} />
              <circle className="fb-inlay" cx={x} cy={midY + g.stringGap} r={6} />
            </g>
          );
        })}

      {/* shading outside the training region */}
      {region &&
        strings.flatMap((s) =>
          frets
            .filter((f) => !(f >= region.fretMin && f <= region.fretMax && (!region.strings || region.strings.includes(s))))
            .map((f) => {
              const c = g.cellCenter({ string: s, fret: f });
              const w = g.cellWidth(f);
              return (
                <rect
                  key={`sh${s}:${f}`}
                  className="fb-shade"
                  x={c.x - w / 2}
                  y={c.y - g.stringGap / 2}
                  width={w}
                  height={g.stringGap}
                />
              );
            }),
        )}

      {/* frets + nut */}
      {frets.slice(1).map((f) => (
        <line
          key={`f${f}`}
          className="fb-fret"
          x1={g.fretX(f)}
          x2={g.fretX(f)}
          y1={g.top - g.stringGap / 2}
          y2={g.bottom + g.stringGap / 2}
        />
      ))}
      <line
        className="fb-nut"
        x1={g.nutX}
        x2={g.nutX}
        y1={g.top - g.stringGap / 2}
        y2={g.bottom + g.stringGap / 2}
      />

      {/* strings (thicker = lower) */}
      {strings.map((s) => (
        <g key={`s${s}`}>
          <line
            className="fb-string"
            x1={g.nutX - 46}
            x2={g.fretX(fretCount)}
            y1={g.stringY(s)}
            y2={g.stringY(s)}
            strokeWidth={1.2 + (stringCount - s) * 0.6}
          />
          <text className="fb-string-name" x={6} y={g.stringY(s)}>
            {tuning.stringNames[s]}
          </text>
        </g>
      ))}

      {/* fret numbers */}
      {frets.map((f) => (
        <text key={`n${f}`} className="fb-fret-num" x={g.cellCenter({ string: 0, fret: f }).x} y={g.bottom + 34}>
          {f}
        </text>
      ))}

      {/* markers */}
      {markers.map((m, i) => {
        const c = g.cellCenter(m.pos);
        const r = RADIUS[m.kind];
        return (
          <g key={`${m.kind}${m.pos.string}:${m.pos.fret}:${i}`} className={`mk mk--${m.kind}${m.dim ? ' is-dim' : ''}`}>
            {r > 0 && <circle cx={c.x} cy={c.y} r={r} />}
            {m.label && (
              <text x={c.x} y={c.y}>
                {m.label}
              </text>
            )}
          </g>
        );
      })}

      {/* click targets on top */}
      {onPositionClick &&
        strings.flatMap((s) =>
          frets.map((f) => {
            const c = g.cellCenter({ string: s, fret: f });
            const w = g.cellWidth(f);
            return (
              <rect
                key={`hit${s}:${f}`}
                className="fb-hit"
                x={c.x - w / 2}
                y={c.y - g.stringGap / 2}
                width={w}
                height={g.stringGap}
                onPointerDown={() => onPositionClick({ string: s, fret: f })}
              />
            );
          }),
        )}
    </svg>
  );
}

export const Fretboard = memo(FretboardImpl);
