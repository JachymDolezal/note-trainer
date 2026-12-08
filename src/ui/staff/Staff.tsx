import { useEffect, useRef, useState } from 'react';
import type { Clef } from '../../core/music/instrument';
import type { Accidental, Spelling } from '../../core/music/note';
import './Staff.css';

type VexModule = typeof import('vexflow/bravura');

let vexPromise: Promise<VexModule> | null = null;

/** VexFlow (+ embedded Bravura font) is ~1 MB, so it's loaded on first use into its own chunk. */
function loadVexFlow(): Promise<VexModule> {
  vexPromise ??= import('vexflow/bravura').then(async (m) => {
    await document.fonts.load('30px Bravura').catch(() => undefined);
    return m;
  });
  return vexPromise;
}

const VF_ACC: Record<Accidental, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' };

/**
 * Bass and guitar are notated an octave above sounding pitch: sounding E1 (low E on bass) is
 * written E2. `spelling` is the *sounding* note; the octave shift happens here and only here.
 */
export function writtenKey(s: Spelling, octaveShift = 1): string {
  return `${s.letter.toLowerCase()}${VF_ACC[s.acc]}/${s.octave + octaveShift}`;
}

const CLEF_TITLE: Record<Clef, string> = { bass: 'Bass clef', treble: 'Treble clef' };

const HEIGHT = 170;

interface Props {
  spelling: Spelling | null;
  clef?: Clef;
  /** Octaves between sounding and written pitch. */
  octaveShift?: number;
  width?: number;
}

export function Staff({ spelling, clef = 'bass', octaveShift = 1, width = 190 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [vf, setVf] = useState<VexModule | null>(null);
  const [failed, setFailed] = useState(false);
  const key = spelling ? writtenKey(spelling, octaveShift) : null;
  const acc = spelling?.acc ?? 0;

  useEffect(() => {
    let alive = true;
    loadVexFlow().then(
      (m) => alive && setVf(m),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !vf) return;
    el.innerHTML = '';
    const renderer = new vf.Renderer(el, vf.Renderer.Backends.SVG);
    renderer.resize(width, HEIGHT);
    const ctx = renderer.getContext();
    const stave = new vf.Stave(4, 32, width - 10);
    stave.addClef(clef).setContext(ctx).draw();
    if (key) {
      const note = new vf.StaveNote({ keys: [key], duration: 'w', clef });
      if (acc !== 0) note.addModifier(new vf.Accidental(VF_ACC[acc]), 0);
      vf.Formatter.FormatAndDraw(ctx, stave, [note]);
    }
  }, [vf, key, acc, clef, width]);

  return (
    <div className="staff" style={{ width, height: HEIGHT }} title={`${CLEF_TITLE[clef]} — ${octaveShift ? 'written an octave above sounding pitch' : 'written at sounding pitch'}`}>
      {failed && <span className="staff__fallback">Notation failed to load</span>}
      {!vf && !failed && <span className="staff__fallback">…</span>}
      <div ref={ref} />
    </div>
  );
}
