import { useState, type CSSProperties, type ReactNode } from 'react';
import { buzz } from '../core/haptics';

/** Pads act on pointerdown; swallow the ghost click that follows if the press swaps the screen. */
let guardUntil = 0;
let guardEl: Element | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    if (e.detail > 0 && performance.now() < guardUntil && !(guardEl && guardEl.isConnected && guardEl.contains(e.target as Node))) { e.preventDefault(); e.stopPropagation(); guardUntil = 0; }
  }, true);
}
export type Tone = 'a' | 'b' | 'unit' | 'hum';
type Props = { label: string; onPress?: () => void; tone?: Tone; on?: boolean; glow?: 'good' | 'bad' | null; disabled?: boolean; round?: boolean; size?: number; className?: string; style?: CSSProperties; children?: ReactNode; pressed?: boolean; onRelease?: () => void };

export function Pad({ label, onPress, tone, on, glow, disabled, round, size, className = '', style, children, pressed, onRelease }: Props) {
  const [down, setDown] = useState(false);
  const up = () => { if (down) onRelease?.(); setDown(false); };
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled}
      className={`pad ${tone && tone !== 'a' ? tone : tone === 'a' ? 'a' : ''} ${round ? 'round' : ''} ${on ? 'on' : ''} ${glow ? `g-${glow}` : ''} ${down ? 'is-down' : ''} ${className}`}
      style={size ? { minWidth: size, minHeight: size, width: round ? size : undefined, ...style } : style}
      onPointerDown={(e) => {
        if (disabled) return;
        guardUntil = performance.now() + 380; guardEl = e.currentTarget; setDown(true);
        try { (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId); } catch { /* synthetic */ }
        buzz(5); onPress?.();
      }}
      onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
      onClick={(e) => { if (!disabled && e.detail === 0) onPress?.(); }}>
      {children}
    </button>
  );
}
