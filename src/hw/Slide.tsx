/** A small two-position slide switch with a ridged cap. */
export function Slide({ on, onToggle, label, caption }: { on: boolean; onToggle: (v: boolean) => void; label: string; caption?: string }) {
  return (
    <span className="ctl">
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={`slide ${on ? 'on' : ''}`}
        onClick={() => onToggle(!on)}><i /></button>
      {caption && <span className="cap">{caption}</span>}
    </span>
  );
}
