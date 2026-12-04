import type { Photo } from '../core/idea';

/** Small prints of the idea's photos. Tap one to mark it up again; ✕ removes it. */
export function PhotoTray({ photos, onOpen, onRemove }: { photos: Photo[]; onOpen(p: Photo): void; onRemove(p: Photo): void }) {
  if (!photos.length) return null;
  return (
    <div className="tray" aria-label="Photos">
      {photos.map((p, i) => (
        <span key={p.id} className="print" style={{ ['--r' as string]: `${(i % 3) - 1}deg` }}>
          <button type="button" className="print-img" aria-label={`Photo ${i + 1}, mark up`} onClick={() => onOpen(p)}><img src={p.marked} alt="" /></button>
          <button type="button" className="print-x" aria-label={`Remove photo ${i + 1}`} onClick={() => onRemove(p)}>✕</button>
        </span>
      ))}
    </div>
  );
}
