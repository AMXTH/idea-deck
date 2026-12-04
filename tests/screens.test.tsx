import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { App } from '../src/App';
import { SummarySheet } from '../src/screens/SummarySheet';
import { useIdeas } from '../src/core/ideas';
import { blankIdea, type Idea } from '../src/core/idea';

afterEach(cleanup);
beforeEach(() => { location.hash = ''; });

const plant = (): Idea => ({ ...blankIdea('p1', 1000), title: 'Thirsty Plant', pitch: 'Snap the soil.', talkMs: 12 * 60000,
  sections: { summary: 'A plant helper.', what: [], who: [], features: ['Soil photo', 'Gentle nudge'], look: [], questions: [] } });

describe('screens', () => {
  it('opens on the recorder when there are no open ideas', () => {
    useIdeas.setState({ ideas: [], loaded: true });
    const { getByRole } = render(<App />);
    expect(getByRole('button', { name: /^record/i })).toBeTruthy();
  });

  it('opens on the deck when an idea is open, showing its tape', () => {
    useIdeas.setState({ ideas: [plant()], loaded: true });
    const { getByRole } = render(<App />);
    expect(getByRole('button', { name: /Thirsty Plant/ })).toBeTruthy();
  });

  it('tapping a tape opens the recorder on that idea', () => {
    useIdeas.setState({ ideas: [plant()], loaded: true });
    const { getByRole } = render(<App />);
    fireEvent.click(getByRole('button', { name: /Thirsty Plant/ }));
    expect(location.hash).toBe('#rec/p1');
  });

  it('summary sheet hides empty sections and edits a line', () => {
    useIdeas.setState({ ideas: [plant()], loaded: true });
    const { queryByText, getByText, getByDisplayValue } = render(<SummarySheet idea={useIdeas.getState().ideas[0]} />);
    expect(queryByText("Who it's for")).toBeNull();
    expect(getByText('Key features')).toBeTruthy();
    fireEvent.click(getByText('Gentle nudge'));
    const input = getByDisplayValue('Gentle nudge');
    fireEvent.change(input, { target: { value: 'Gentle nudge, never nagging' } });
    fireEvent.blur(input);
    expect(useIdeas.getState().ideas[0].sections.features).toEqual(['Soil photo', 'Gentle nudge, never nagging']);
  });
});
