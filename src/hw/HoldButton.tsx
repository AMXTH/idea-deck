import { useEffect, useRef, useState, type ReactNode } from 'react';
import { buzz } from '../core/haptics';

/** Hold to confirm: a ring fills while held; releasing early cancels. */
export function HoldButton({ label, onConfirm, ms = 500, disabled, children, caption }: { label: string; onConfirm: () => void; ms?: number; disabled?: boolean; children?: ReactNode; caption?: string }) {
  const [held, setHeld] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => { if (t.current) clearTimeout(t.current); t.current = null; setHeld(false); };
  const start = () => {
    if (disabled || t.current) return;
    setHeld(true);
    t.current = setTimeout(() => { t.current = null; setHeld(false); buzz(30); onConfirm(); }, ms);
  };
  useEffect(() => cancel, []);
  return (
    <span className="ctl">
      <button type="button" aria-label={`${label} (hold)`} disabled={disabled} className={`hold ${held ? 'held' : ''}`}
        style={{ ['--ms' as string]: `${ms}ms` }}
        onPointerDown={(e) => { e.preventDefault(); start(); }} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
        onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
        onKeyUp={cancel} onContextMenu={(e) => e.preventDefault()}>
        <span className="ring" />{children}
      </button>
      {caption && <span className="cap">{caption}</span>}
    </span>
  );
}
