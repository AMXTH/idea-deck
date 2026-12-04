import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { buzz } from '../core/haptics';
import { Pad, Icon } from '../hw';
import { Tape, hashOf } from './Tape';
import { openIdeas, useIdeas } from '../core/ideas';
import { useToast } from '../core/toast';
import { go } from '../core/route';
import type { Idea } from '../core/idea';

/** Home: a stack of tapes, newest in front. Scrolling tilts the stack, and it settles when you stop. */
export function Deck() {
  const ideas = useIdeas((s) => s.ideas);
  const remove = useIdeas((s) => s.remove);
  const restore = useIdeas((s) => s.restore);
  const toast = useToast((s) => s.show);
  const list = openIdeas(ideas); // most pressing first
  const [front, setFront] = useState(0);
  const n = list.length, f = n ? ((front % n) + n) % n : 0;
  // Back to front: the tape after the front one sits just behind it, so fast-forward pulls it forward.
  const open = Array.from({ length: n }, (_, k) => list[(f + n - 1 - k) % n]);
  const [menu, setMenu] = useState<Idea | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const last = useRef({ y: 0, t: 0 });
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { const b = box.current; if (b) b.scrollTop = b.scrollHeight; }, [open.length]);

  const onScroll = () => {
    const b = box.current; if (!b) return;
    const now = performance.now(), dy = b.scrollTop - last.current.y, dt = Math.max(16, now - last.current.t);
    last.current = { y: b.scrollTop, t: now };
    const tilt = Math.max(-10, Math.min(10, (dy / dt) * 6));
    b.style.setProperty('--tilt', `${tilt}deg`);
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => b.style.setProperty('--tilt', '0deg'), 90);
  };

  /** Rewind / fast-forward: bring the previous / next tape to the front, with a slide where the browser can. */
  const step = (d: 1 | -1) => {
    if (n < 2) return;
    buzz(6);
    const b = box.current;
    if (b) { b.style.setProperty('--tilt', `${d * -7}deg`); if (settle.current) clearTimeout(settle.current); settle.current = setTimeout(() => b.style.setProperty('--tilt', '0deg'), 140); }
    const go = () => flushSync(() => setFront((x) => x + d));
    const vt = (document as any).startViewTransition;
    if (vt && !matchMedia('(prefers-reduced-motion: reduce)').matches) vt.call(document, go); else go();
  };
  const hold = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval>; repeated?: boolean }>({});
  const holdStart = (d: 1 | -1) => { hold.current.repeated = false; hold.current.t = setTimeout(() => { hold.current.i = setInterval(() => { hold.current.repeated = true; step(d); }, 280); }, 420); };
  const holdEnd = () => { clearTimeout(hold.current.t); clearInterval(hold.current.i); };
  const transport = (d: 1 | -1, label: string, icon: 'rew' | 'ff') => (
    <span className="bay mini">
      <button type="button" className="key mini dark" aria-label={label} disabled={n < 2}
        onPointerDown={() => holdStart(d)} onPointerUp={holdEnd} onPointerLeave={holdEnd} onPointerCancel={holdEnd}
        onClick={() => { if (hold.current.repeated) { hold.current.repeated = false; return; } step(d); }}><Icon name={icon} size={20} /></button>
    </span>
  );

  const del = (i: Idea) => {
    setMenu(null); remove(i.id);
    toast({ msg: `Deleted “${i.title || 'Untitled idea'}”`, action: { label: 'Undo', run: () => restore(i) } }, 6000);
  };

  return (
    <div className="screen deck">
      <div className="bar">
        <Pad label="Recorder" onPress={() => go('#rec')}><Icon name="tape" /></Pad>
        <div className="title">Idea Deck<small>{open.length ? `${open.length} open idea${open.length > 1 ? 's' : ''}` : 'nothing open'}</small></div>
        <Pad label="Settings" onPress={() => go('#settings')}><Icon name="gear" /></Pad>
      </div>
      <div className="wallet" ref={box} onScroll={onScroll}>
        <div className="stack">
          {open.length === 0 && <Tape blank />}
          {open.map((i, k) => (
            <Tape key={i.id} idea={i} style={{ viewTransitionName: `tape-${i.id}`, ['--r' as string]: k === open.length - 1 ? '0deg' : `${((hashOf(i.id) % 7) - 3) * 0.25}deg` }}
              onOpen={() => go(`#rec/${i.id}`)} onLongPress={() => setMenu(i)} />
          ))}
        </div>
      </div>
      <div className="transport">
        {transport(-1, 'Rewind', 'rew')}
        <span className="bay mini new"><button type="button" className="key mini" aria-label="New idea" onClick={() => { buzz(14); go('#rec'); }}><Icon name="bulb" size={24} /></button></span>
        {transport(1, 'Fast forward', 'ff')}
      </div>
      {menu && (
        <div className="sheet" onClick={() => setMenu(null)}>
          <div className="panel body-graphite menu" onClick={(e) => e.stopPropagation()}>
            <b>{menu.title || 'Untitled idea'}</b>
            <button type="button" onClick={() => { setMenu(null); go(`#rec/${menu.id}`); }}><Icon name="tape" /> Open in recorder</button>
            <button type="button" className="danger" onClick={() => del(menu)}><Icon name="trash" /> Delete idea</button>
            <button type="button" onClick={() => setMenu(null)}><Icon name="x" /> Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
