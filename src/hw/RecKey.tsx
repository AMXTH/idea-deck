import { buzz } from '../core/haptics';

/** The big latching record key: press and it stays down while recording; press again and it pops up. */
/** The white symbol morphs: circle (ready) → square (recording, press to stop) → pause bars (auto-paused) and back. */
export function RecKey({ down, paused, onToggle, label = 'Record' }: { down: boolean; paused?: boolean; onToggle: () => void; label?: string }) {
  return (
    <div className="bay">
      <button type="button" className={`key ${down ? 'down' : ''}`} aria-pressed={down} aria-label={label}
        onPointerDown={(e) => { e.preventDefault(); buzz(down ? 8 : 18); onToggle(); }}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(); } }}>
        <span className="glyph" data-mode={!down ? 'idle' : paused ? 'paused' : 'rec'} aria-hidden="true"><b /><b /></span>
      </button>
    </div>
  );
}
