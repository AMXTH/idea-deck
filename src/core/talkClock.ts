/** Counts only time spent talking: time runs while the last sign of speech is within GRACE ms. */
export const GRACE = 1500;

export function createTalkClock(now: () => number = Date.now) {
  let lastAct = -Infinity;
  let lastTick = now();
  return {
    activity() {
      const t = now();
      if (t > lastAct + GRACE) lastTick = Math.max(lastTick, t); // waking from silence: count from now
      lastAct = t;
    },
    /** Milliseconds of talking since the previous tick. */
    tick(): number {
      const t = now();
      const add = Math.max(0, Math.min(t, lastAct + GRACE) - lastTick);
      lastTick = t;
      return add;
    },
  };
}

/** The recorder pauses itself after `after` ms with no voice and wakes the moment voice returns. */
export function createPauseGate(now: () => number = Date.now, after = 10_000) {
  let last = now();
  return { wake() { last = now(); }, paused: () => now() - last > after };
}
