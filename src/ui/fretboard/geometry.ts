import type { FretPos } from '../../core/music/fretboard';

export interface BoardGeometry {
  width: number;
  height: number;
  /** x of the nut. */
  nutX: number;
  /** x of fret wire n (n = 0 is the nut). */
  fretX: (n: number) => number;
  /** y of string index (0 = lowest string, drawn at the bottom like tab). */
  stringY: (s: number) => number;
  /** Center of the cell where you press a position (open strings sit left of the nut). */
  cellCenter: (p: FretPos) => { x: number; y: number };
  /** Width of the cell for fret n. */
  cellWidth: (n: number) => number;
  stringGap: number;
  top: number;
  bottom: number;
}

const OPEN_W = 56;
const PAD_X = 12;
const PAD_TOP = 18;
const PAD_BOTTOM = 46;
const STRING_GAP = 40;

/**
 * Fret spacing: a blend of the real (logarithmic) spacing and even spacing, so a 24-fret neck
 * still looks like a bass but high frets stay clickable.
 */
export function createGeometry(stringCount: number, fretCount: number, width = 1100): BoardGeometry {
  const nutX = PAD_X + OPEN_W;
  const boardW = width - nutX - PAD_X;
  const real = (n: number) => 1 - 2 ** (-n / 12);
  const realMax = real(fretCount);
  const blend = 0.55;
  const fretX = (n: number) => nutX + boardW * (blend * (real(n) / realMax) + (1 - blend) * (n / fretCount));
  const top = PAD_TOP;
  const bottom = PAD_TOP + (stringCount - 1) * STRING_GAP;
  const stringY = (s: number) => bottom - s * STRING_GAP;
  const cellWidth = (n: number) => (n === 0 ? OPEN_W : fretX(n) - fretX(n - 1));
  const cellCenter = (p: FretPos) => ({
    x: p.fret === 0 ? nutX - OPEN_W / 2 : (fretX(p.fret - 1) + fretX(p.fret)) / 2,
    y: stringY(p.string),
  });
  return {
    width,
    height: bottom + PAD_BOTTOM,
    nutX,
    fretX,
    stringY,
    cellCenter,
    cellWidth,
    stringGap: STRING_GAP,
    top,
    bottom,
  };
}

export const SINGLE_INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
export const DOUBLE_INLAYS = [12, 24];
