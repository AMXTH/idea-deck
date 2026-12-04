import { useEffect, useRef, useState } from 'react';
import { Pad, Icon } from '../hw';

export const INKS = [
  { c: '#ff3b30', n: 'Red' }, { c: '#f2ce00', n: 'Yellow' }, { c: '#1e90ff', n: 'Blue' }, { c: '#2fd16a', n: 'Green' }, { c: '#1e2433', n: 'Black' }, { c: '#ffffff', n: 'White' },
];
type Stroke = { c: string; w: number; p: { x: number; y: number }[] };

/** Draw on a photo with a marker: colours, two widths, undo, clear. Resolves to a JPEG data URL. */
export function Markup({ src, onDone, onCancel, max = 1600 }: { src: string; onDone: (dataUrl: string) => void; onCancel: () => void; max?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement | null>(null);
  const strokes = useRef<Stroke[]>([]);
  const cur = useRef<Stroke | null>(null);
  const [ink, setInk] = useState(INKS[0].c);
  const [thick, setThick] = useState(false);
  const [ready, setReady] = useState(false);
  const [, force] = useState(0);
  useEffect(() => {
    const im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = cv.current!; c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); img.current = im; redraw(); setReady(true); };
    im.src = src;
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  const redraw = () => {
    const c = cv.current; if (!c) return; const g = c.getContext('2d'); if (!g) return;
    if (img.current) g.drawImage(img.current, 0, 0, c.width, c.height);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [...strokes.current, ...(cur.current ? [cur.current] : [])]) {
      g.strokeStyle = s.c; g.lineWidth = s.w; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = s.w * 0.4;
      g.beginPath(); s.p.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); if (s.p.length === 1) g.lineTo(s.p[0].x + 0.1, s.p[0].y); g.stroke();
    }
    g.shadowBlur = 0;
  };
  const at = (e: React.PointerEvent) => { const c = cv.current!, r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }; };
  const w = () => (cv.current ? Math.max(3, cv.current.width / (thick ? 70 : 170)) : 4);
  return (
    <div className="markup" role="dialog" aria-label="Mark up photo">
      <canvas ref={cv} style={{ touchAction: 'none' }}
        onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); cur.current = { c: ink, w: w(), p: [at(e)] }; redraw(); }}
        onPointerMove={(e) => { if (cur.current) { cur.current.p.push(at(e)); redraw(); } }}
        onPointerUp={() => { if (cur.current) strokes.current.push(cur.current); cur.current = null; redraw(); force((n) => n + 1); }} />
      <div className="mk-tools">
        <span className="mk-marker" style={{ color: ink }} aria-hidden="true"><Icon name="marker" size={26} /></span>
        <div className="mk-inks" role="radiogroup" aria-label="Marker colour">
          {INKS.map((k) => <button key={k.c} role="radio" aria-checked={ink === k.c} aria-label={k.n} className={`mk-ink ${ink === k.c ? 'on' : ''}`} style={{ background: k.c }} onClick={() => setInk(k.c)} />)}
        </div>
        <button className={`mk-w ${thick ? 'on' : ''}`} aria-label={thick ? 'Thick marker' : 'Thin marker'} onClick={() => setThick((v) => !v)}><i style={{ width: thick ? 14 : 6, height: thick ? 14 : 6, background: ink }} /></button>
      </div>
      <div className="bar">
        <Pad label="Cancel" onPress={onCancel}><Icon name="x" /></Pad>
        <Pad label="Undo" disabled={!strokes.current.length} onPress={() => { strokes.current.pop(); redraw(); force((n) => n + 1); }}><Icon name="undo" /></Pad>
        <Pad label="Clear marks" disabled={!strokes.current.length} onPress={() => { strokes.current = []; redraw(); force((n) => n + 1); }}><Icon name="trash" /></Pad>
        <span style={{ flex: 1 }} />
        <Pad label="Keep photo" tone="unit" disabled={!ready} onPress={() => onDone(cv.current!.toDataURL('image/jpeg', 0.82))}><Icon name="check" /></Pad>
      </div>
    </div>
  );
}
