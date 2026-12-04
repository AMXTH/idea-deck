import { describe, it, expect, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { blankIdea, type Idea } from '../src/core/idea';
import { openIdeas } from '../src/core/ideas';
import { ideaMarkdown, parseIdeaMarkdown, updateIndex } from '../src/core/format';
import { PriorityKnob } from '../src/hw';
import { Tape } from '../src/screens/Tape';

afterEach(cleanup);
const idea = (id: string, priority: Idea['priority'], updatedAt: number): Idea => ({ ...blankIdea(id, 0), title: id, priority, updatedAt });

describe('priority', () => {
  it('new ideas start in the middle (secondary)', () => {
    expect(blankIdea('x').priority).toBe('secondary');
  });

  it('orders open ideas immediate → secondary → distant, newest first within each', () => {
    const list = [idea('d', 'distant', 9), idea('s1', 'secondary', 1), idea('i', 'immediate', 0), idea('s2', 'secondary', 5)];
    expect(openIdeas(list).map((i) => i.id)).toEqual(['i', 's2', 's1', 'd']);
  });

  it('treats ideas saved before priorities existed as secondary', () => {
    const old = { ...idea('old', 'secondary', 3) } as Partial<Idea>; delete old.priority;
    expect(openIdeas([idea('d', 'distant', 9), old as Idea]).map((i) => i.id)).toEqual(['old', 'd']);
  });

  it('writes priority into idea.md and the index, and reads it back', () => {
    const md = ideaMarkdown({ ...idea('Nap Timer', 'immediate', 0) });
    expect(md).toContain('\npriority: immediate\n');
    expect(parseIdeaMarkdown(md).meta.priority).toBe('immediate');
    const next = updateIndex([], { folder: 'f', title: 't', pitch: '', minutes: 1, sentAt: 1, priority: 'distant' });
    expect(next[0].priority).toBe('distant');
  });

  it('the knob clicks round distant → secondary → immediate → distant', () => {
    const seen: string[] = [];
    const { getByRole, rerender } = render(<PriorityKnob value="secondary" onChange={(v) => seen.push(v)} />);
    fireEvent.click(getByRole('button'));
    rerender(<PriorityKnob value="immediate" onChange={(v) => seen.push(v)} />);
    fireEvent.click(getByRole('button'));
    expect(seen).toEqual(['immediate', 'distant']);
    expect(getByRole('button').getAttribute('aria-label')).toMatch(/immediate/);
  });

  it('a tape wears a sticker for its priority', () => {
    const { container } = render(<Tape idea={idea('Nap Timer', 'immediate', 0)} />);
    expect(container.querySelector('.sticker[data-p="immediate"]')).toBeTruthy();
  });
});
