import { useRef } from 'react';
import { Icon } from './Icon';
import { buzz } from '../core/haptics';
import { PRIORITIES, type Priority } from '../core/idea';

export const PRIORITY_LOOK: Record<Priority, { icon: 'flame' | 'pot' | 'scope'; color: string; angle: number; name: string }> = {
  distant: { icon: 'scope', color: '#6fa8dc', angle: -60, name: 'distant' },
  secondary: { icon: 'pot', color: '#f2b632', angle: 0, name: 'secondary, stewing' },
  immediate: { icon: 'flame', color: '#ff5a3c', angle: 60, name: 'immediate' },
};

/** A knurled three-detent knob: telescope (far off), steaming pot (stewing), flame (right now). Tap clicks it round; drag turns it. */
export function PriorityKnob({ value, onChange, nudge }: { value: Priority; onChange(p: Priority): void; nudge?: boolean }) {
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const idx = PRIORITIES.indexOf(value);
  const set = (i: number) => { const p = PRIORITIES[Math.max(0, Math.min(2, i))]; if (p !== value) { buzz(8); onChange(p); } };
  return (
    <span className={`pknob ${nudge ? 'nudge' : ''}`}>
      {PRIORITIES.map((p) => {
        const L = PRIORITY_LOOK[p];
        return <span key={p} className={`pk-mark ${p === value ? 'on' : ''}`} style={{ ['--a' as string]: `${L.angle}deg`, color: L.color }} aria-hidden="true"><Icon name={L.icon} size={16} /></span>;
      })}
      <button type="button" className="pk-cap" aria-label={`Priority: ${PRIORITY_LOOK[value].name}`}
        style={{ ['--a' as string]: `${PRIORITY_LOOK[value].angle}deg`, ['--c' as string]: PRIORITY_LOOK[value].color }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, moved: false }; }}
        onPointerMove={(e) => {
          const d = drag.current; if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 22) { d.moved = true; d.x = e.clientX; set(PRIORITIES.indexOf(value) + Math.sign(dx)); }
        }}
        onPointerUp={() => { setTimeout(() => { drag.current = null; }, 0); }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(idx + 1); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(idx - 1); } }}
        onClick={() => { if (drag.current?.moved) return; set(idx === 2 ? 0 : idx + 1); }}>
        <i />
      </button>
    </span>
  );
}
