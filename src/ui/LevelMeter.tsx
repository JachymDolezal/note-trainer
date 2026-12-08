interface Props {
  db: number | null;
  gateDb: number;
  minDb?: number;
  maxDb?: number;
}

/** Horizontal input level bar with the noise-gate threshold marked. */
export function LevelMeter({ db, gateDb, minDb = -90, maxDb = 0 }: Props) {
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - minDb) / (maxDb - minDb)) * 100));
  const level = db === null || !Number.isFinite(db) ? 0 : pct(db);
  const open = db !== null && db >= gateDb;
  return (
    <div className="level" title={`Input level ${db === null || !Number.isFinite(db) ? '–' : db.toFixed(0)} dBFS`}>
      <div className={`level__bar${open ? ' is-open' : ''}`} style={{ width: `${level}%` }} />
      <div className="level__gate" style={{ left: `${pct(gateDb)}%` }} />
    </div>
  );
}

/** Tuner needle: -50..+50 cents around the nearest note. */
export function CentsNeedle({ cents }: { cents: number | null }) {
  const x = cents === null ? 50 : 50 + Math.max(-50, Math.min(50, cents));
  const inTune = cents !== null && Math.abs(cents) <= 8;
  return (
    <div className="cents">
      <div className="cents__center" />
      {cents !== null && <div className={`cents__needle${inTune ? ' is-tuned' : ''}`} style={{ left: `${x}%` }} />}
      <span className="cents__value">{cents === null ? '' : `${cents > 0 ? '+' : ''}${cents.toFixed(0)}¢`}</span>
    </div>
  );
}
