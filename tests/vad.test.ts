import { describe, it, expect } from 'vitest';
import { createVad } from '../src/core/vad';
import { createPauseGate } from '../src/core/talkClock';

const FRAME = 16; // ~60 fps
function run(vad: ReturnType<typeof createVad>, from: number, ms: number, frame: (t: number) => { db: number; flat: number }) {
  let any = false;
  for (let t = from; t < from + ms; t += FRAME) any = vad.frame(frame(t).db, frame(t).flat, t) || any;
  return any;
}

describe('voice detector', () => {
  it('ignores steady background noise', () => {
    const v = createVad();
    expect(run(v, 0, 5000, () => ({ db: -45 + Math.random(), flat: 0.8 }))).toBe(false);
  });

  it('opens quickly for speech above the room level', () => {
    const v = createVad();
    run(v, 0, 2000, () => ({ db: -45, flat: 0.8 }));
    let opened = -1;
    for (let t = 2000; t < 2300; t += FRAME) if (v.frame(-25, 0.3, t) && opened < 0) opened = t;
    expect(opened).toBeGreaterThan(0);
    expect(opened - 2000).toBeLessThanOrEqual(80);
  });

  it('learns a new louder room (a fan turning on) and stops calling it voice', () => {
    const v = createVad();
    run(v, 0, 2000, () => ({ db: -45, flat: 0.8 }));
    run(v, 2000, 20000, () => ({ db: -30, flat: 0.5 }));
    expect(run(v, 22000, 3000, () => ({ db: -30, flat: 0.5 }))).toBe(false);
  });

  it('ignores a single loud click or a flat whoosh', () => {
    const v = createVad();
    run(v, 0, 2000, () => ({ db: -45, flat: 0.8 }));
    expect(v.frame(-10, 0.3, 2000)).toBe(false);
    expect(run(v, 2100, 500, () => ({ db: -20, flat: 0.9 }))).toBe(false);
  });
});

describe('pause gate', () => {
  it('pauses after 10 s without voice and wakes instantly', () => {
    let t = 0;
    const g = createPauseGate(() => t);
    expect(g.paused()).toBe(false);
    t = 9999; expect(g.paused()).toBe(false);
    t = 10001; expect(g.paused()).toBe(true);
    g.wake(); expect(g.paused()).toBe(false);
    t = 20000; expect(g.paused()).toBe(false);
    t = 20002; expect(g.paused()).toBe(true);
  });
});
