import { describe, it, expect } from 'vitest';
import { createTalkClock } from '../src/core/talkClock';

describe('talk clock', () => {
  it('counts time only while talking', () => {
    let t = 0;
    const c = createTalkClock(() => t);
    c.activity();
    t = 1000; expect(c.tick()).toBe(1000);
    t = 2000; expect(c.tick()).toBe(500);
    t = 5000; expect(c.tick()).toBe(0);
    c.activity();
    t = 5400; expect(c.tick()).toBe(400);
  });
  it('adds nothing before any activity', () => {
    let t = 0;
    const c = createTalkClock(() => t);
    t = 3000; expect(c.tick()).toBe(0);
  });
});
