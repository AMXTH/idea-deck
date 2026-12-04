import { useEffect, useRef, useState } from 'react';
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
  const open = openIdeas(ideas).reverse(); // oldest at the back, newest in front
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
          {open.map((i, n) => (
            <Tape key={i.id} idea={i} style={{ ['--r' as string]: n === open.length - 1 ? '0deg' : `${((hashOf(i.id) % 7) - 3) * 0.25}deg` }}
              onOpen={() => go(`#rec/${i.id}`)} onLongPress={() => setMenu(i)} />
          ))}
        </div>
      </div>
      <button type="button" className="newbtn" onClick={() => go('#rec')}><i />New idea</button>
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
