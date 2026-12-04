import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, fireEvent, cleanup, act } from '@testing-library/react';

vi.mock('../src/core/ideasRepo', async (orig) => ({ ...(await orig<any>()), sendIdea: vi.fn(async () => ({ folder: 'f' })) }));
import { sendIdea } from '../src/core/ideasRepo';
import { App } from '../src/App';
import { useIdeas } from '../src/core/ideas';
import { useSettings } from '../src/core/settings';
import { blankIdea, type Idea } from '../src/core/idea';

const ready = (over: Partial<Idea> = {}): Idea => ({ ...blankIdea('p1', 0), title: 'Nap Timer', transcript: 'words', tidy: 'ok', ...over });
beforeEach(() => { vi.useFakeTimers(); location.hash = '#rec/p1'; useSettings.setState({ ghToken: 't' }); vi.mocked(sendIdea).mockClear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const holdSend = async (getByRole: any) => {
  const b = getByRole('button', { name: /send to github/i });
  fireEvent.pointerDown(b);
  await act(async () => { vi.advanceTimersByTime(600); });
  fireEvent.pointerUp(b);
};

describe('send asks about priority first', () => {
  it('nudges the knob instead of sending when it was never turned', async () => {
    useIdeas.setState({ ideas: [ready()], loaded: true });
    const { getByRole, container } = render(<App />);
    await holdSend(getByRole);
    expect(sendIdea).not.toHaveBeenCalled();
    expect(container.querySelector('.pknob.nudge')).toBeTruthy();
  });

  it('a second hold keeps the current setting and sends', async () => {
    useIdeas.setState({ ideas: [ready()], loaded: true });
    const { getByRole } = render(<App />);
    await holdSend(getByRole);
    await holdSend(getByRole);
    expect(sendIdea).toHaveBeenCalledTimes(1);
  });

  it('turning the knob counts as choosing, and sends on the first hold', async () => {
    useIdeas.setState({ ideas: [ready()], loaded: true });
    const { getByRole } = render(<App />);
    fireEvent.click(getByRole('button', { name: /^priority/i }));
    expect(useIdeas.getState().ideas[0]).toMatchObject({ priority: 'immediate', prioritySet: true });
    await holdSend(getByRole);
    expect(sendIdea).toHaveBeenCalledTimes(1);
  });
});
