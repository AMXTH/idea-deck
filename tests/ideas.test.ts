import { describe, it, expect, beforeEach } from 'vitest';
import { useIdeas } from '../src/core/ideas';

beforeEach(() => useIdeas.setState({ ideas: [], loaded: true }));

describe('ideas store', () => {
  it('creates open ideas and appends transcript with a space', () => {
    const i = useIdeas.getState().create();
    useIdeas.getState().appendTranscript(i.id, 'hello');
    useIdeas.getState().appendTranscript(i.id, 'world');
    const got = useIdeas.getState().ideas.find((x) => x.id === i.id)!;
    expect(got.transcript).toBe('hello world');
    expect(got.status).toBe('open');
    expect(got.updatedAt).toBeGreaterThanOrEqual(i.createdAt);
  });
  it('adds talking time', () => {
    const i = useIdeas.getState().create();
    useIdeas.getState().addTalk(i.id, 1500);
    useIdeas.getState().addTalk(i.id, 500);
    expect(useIdeas.getState().ideas[0].talkMs).toBe(2000);
  });
  it('marks sent ideas and keeps their folder', () => {
    const i = useIdeas.getState().create();
    useIdeas.getState().markSent(i.id, '2026-12-04-x');
    const got = useIdeas.getState().ideas[0];
    expect(got.status).toBe('sent');
    expect(got.folder).toBe('2026-12-04-x');
    expect(got.sentAt).toBeTypeOf('number');
  });
  it('removes and restores an idea', () => {
    const i = useIdeas.getState().create();
    useIdeas.getState().remove(i.id);
    expect(useIdeas.getState().ideas).toHaveLength(0);
    useIdeas.getState().restore(i);
    expect(useIdeas.getState().ideas[0].id).toBe(i.id);
  });
});
