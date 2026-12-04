const COLS = ['g', 'g', 'g', 'g', 'g', 'g', 'y', 'y', 'o', 'r'];

/** Two rows of small rectangular level lights, green to red. level is 0..1. */
export function SegMeter({ level, rows = 2 }: { level: number; rows?: number }) {
  const n = Math.round(Math.max(0, Math.min(1, level)) * COLS.length);
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => {
        const lit = Math.max(0, n - (r > 0 && n > 1 && n < COLS.length ? 1 : 0));
        return (
          <div className="row" key={r}>
            <span className="ch">{r === 0 ? 'L' : 'R'}</span>
            {COLS.map((c, i) => <i key={i} className={`seg ${c} ${i < lit ? 'on' : ''}`} />)}
          </div>
        );
      })}
    </div>
  );
}
