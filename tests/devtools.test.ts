import { describe, it, expect } from 'vitest';
import { issueBody, REPO } from '../src/devnotes/github';
import { probeContext } from '../src/devnotes/NotesTab';

describe('dev notes', () => {
  it('files app notes against the app repo, not the ideas repo', () => {
    expect(REPO).toBe('AMXTH/idea-deck');
  });
  it('attaches the screen and the idea on it', () => {
    const ctx = probeContext([{ id: 'i1', title: 'Nap Timer', talkMs: 180000 }], '#rec/i1');
    const body = issueBody({ id: 'n1', text: 'REC key sticks', tag: 'bug', at: 0, context: ctx });
    expect(body).toContain('"screen": "rec"');
    expect(body).toContain('"title": "Nap Timer"');
    expect(body).toContain('"minutes": 3');
  });
});
