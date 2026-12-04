import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
afterEach(cleanup);
import { RecKey, Counter, SegMeter, HoldButton, wearSvg } from '../src/hw';

describe('hardware kit', () => {
  it('RecKey shows its latched state', () => {
    const t = vi.fn();
    const { getByRole, rerender } = render(<RecKey down={false} onToggle={t} />);
    const k = getByRole('button');
    expect(k.getAttribute('aria-pressed')).toBe('false');
    fireEvent.pointerDown(k);
    expect(t).toHaveBeenCalledTimes(1);
    rerender(<RecKey down onToggle={t} />);
    expect(k.getAttribute('aria-pressed')).toBe('true');
    expect(k.className).toContain('down');
  });
  it('Counter pads to three digits and caps at 999', () => {
    const a = render(<Counter value={7} />);
    expect([...a.container.querySelectorAll('.drum')].map((d) => d.textContent)).toEqual(['0', '0', '7']);
    const b = render(<Counter value={1234} />);
    expect([...b.container.querySelectorAll('.drum')].map((d) => d.textContent)).toEqual(['9', '9', '9']);
  });
  it('SegMeter lights segments in proportion to level', () => {
    const { container } = render(<SegMeter level={0.5} />);
    const rows = container.querySelectorAll('.row');
    expect(rows.length).toBe(2);
    expect(rows[0].querySelectorAll('.seg.on').length).toBe(5);
  });
  it('HoldButton confirms only after a full hold', () => {
    vi.useFakeTimers();
    const ok = vi.fn();
    const { getByRole } = render(<HoldButton label="Send" onConfirm={ok} />);
    const b = getByRole('button');
    fireEvent.pointerDown(b); act(() => { vi.advanceTimersByTime(300); }); fireEvent.pointerUp(b);
    act(() => { vi.advanceTimersByTime(600); });
    expect(ok).not.toHaveBeenCalled();
    fireEvent.pointerDown(b); act(() => { vi.advanceTimersByTime(520); });
    expect(ok).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
  it('wear is stable for a seed and differs between seeds', () => {
    expect(wearSvg(3, 100, 100)).toBe(wearSvg(3, 100, 100));
    expect(wearSvg(3, 100, 100)).not.toBe(wearSvg(4, 100, 100));
  });
});
