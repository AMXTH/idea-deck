import { buzz } from '../core/haptics';

/** The big latching record key: press and it stays down while recording; press again and it pops up. */
export function RecKey({ down, onToggle, label = 'Record' }: { down: boolean; onToggle: () => void; label?: string }) {
  return (
    <div className="bay">
      <button type="button" className={`key ${down ? 'down' : ''}`} aria-pressed={down} aria-label={label}
        onPointerDown={(e) => { e.preventDefault(); buzz(down ? 8 : 18); onToggle(); }}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(); } }}>
        <i />
      </button>
    </div>
  );
}
