import { describe, it, expect, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { RecKey } from '../src/hw';
import { Deck } from '../src/screens/Deck';
import { useIdeas } from '../src/core/ideas';
import { blankIdea, type Idea } from '../src/core/idea';

afterEach(cleanup);

describe('#2 REC symbol morphs', () => {
  it('circle when idle, square while recording, pause sign while auto-paused', () => {
    const { container, rerender } = render(<RecKey down={false} onToggle={() => {}} />);
    const glyph = () => container.querySelector('.glyph')!;
    expect(glyph().getAttribute('data-mode')).toBe('idle');
    rerender(<RecKey down onToggle={() => {}} />);
    expect(glyph().getAttribute('data-mode')).toBe('rec');
    rerender(<RecKey down paused onToggle={() => {}} />);
    expect(glyph().getAttribute('data-mode')).toBe('paused');
  });
});

describe('#3 deck transport keys', () => {
  const idea = (id: string, p: Idea['priority']): Idea => ({ ...blankIdea(id, 0), title: id, priority: p, prioritySet: true });
  const front = (c: HTMLElement) => { const t = c.querySelectorAll('.tape'); return t[t.length - 1].getAttribute('aria-label')!; };

  it('fast-forward and rewind step which tape is in front, wrapping round', () => {
    useIdeas.setState({ ideas: [idea('Alpha', 'immediate'), idea('Bravo', 'secondary'), idea('Charlie', 'distant')], loaded: true });
    const { container, getByRole } = render(<Deck />);
    expect(front(container)).toMatch(/^Alpha/);
    fireEvent.click(getByRole('button', { name: 'Fast forward' }));
    expect(front(container)).toMatch(/^Bravo/);
    fireEvent.click(getByRole('button', { name: 'Rewind' }));
    fireEvent.click(getByRole('button', { name: 'Rewind' }));
    expect(front(container)).toMatch(/^Charlie/);
  });

  it('has a New idea key with a bulb, shaped like the REC key', () => {
    useIdeas.setState({ ideas: [], loaded: true });
    const { getByRole } = render(<Deck />);
    const k = getByRole('button', { name: 'New idea' });
    expect(k.className).toMatch(/\bkey\b/);
    expect(k.querySelector('.ico')).toBeTruthy();
  });
});
