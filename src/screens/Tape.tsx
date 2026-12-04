import { useRef } from 'react';
import { Counter, Icon, PRIORITY_LOOK } from '../hw';
import { minutesOf, priorityOf, type Idea } from '../core/idea';

const LABELS = ['teal', 'stripe', 'mustard', 'cream', 'sky', 'rose'];
export const hashOf = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/** One idea as a cassette: marker title on the label strip, handwritten pitch, minute counter. */
export function Tape({ idea, onOpen, onLongPress, style, blank }: { idea?: Idea; onOpen?(): void; onLongPress?(): void; style?: React.CSSProperties; blank?: boolean }) {
  const h = hashOf(idea?.id ?? 'blank');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longFired = useRef(false);
  const title = idea?.title || 'Untitled idea';
  const pitch = idea?.pitch || idea?.sections.summary || '';
  const cancel = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  return (
    <button type="button" className={`tape L-${blank ? 'cream' : LABELS[h % LABELS.length]}`} style={style}
      aria-label={blank ? 'Blank tape' : `${title}. ${pitch} ${minutesOf(idea!)} minutes, ${PRIORITY_LOOK[priorityOf(idea!)].name}`}
      onPointerDown={() => { longFired.current = false; cancel(); if (onLongPress) timer.current = setTimeout(() => { longFired.current = true; onLongPress(); }, 550); }}
      onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => { if (longFired.current) { longFired.current = false; return; } onOpen?.(); }}>
      <i className="scr s1" /><i className="scr s2" /><i className="scr s3" /><i className="scr s4" />
      <span className="lab">
        {!blank && (() => { const p = priorityOf(idea!), L = PRIORITY_LOOK[p]; return <span className="sticker" data-p={p} style={{ ['--c' as string]: L.color }}><Icon name={L.icon} /></span>; })()}
        <span className="strip"><span className="mk" style={{ transform: `rotate(${((h >> 3) % 5 - 2) * 0.5}deg)` }}>{blank ? '' : title}</span></span>
        <span className="pt">{blank ? 'No open ideas — press New idea' : pitch}</span>
        <span className="win"><span className="reel" /><span className="mid" /><span className="reel" /></span>
        {!blank && <span className="dt">{day(idea!.createdAt)}</span>}
        {!blank && <span className="cnt"><Counter value={minutesOf(idea!)} small /></span>}
      </span>
      <span className="foot"><b /><b /><b /><b /></span>
    </button>
  );
}
