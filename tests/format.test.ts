import { describe, it, expect } from 'vitest';
import { slugify, folderFor, uniqueFolder } from '../src/core/slug';
import { ideaMarkdown, transcriptMarkdown, parseIdeaMarkdown, updateIndex } from '../src/core/format';
import { blankIdea, type Idea } from '../src/core/idea';

const idea = (): Idea => ({
  ...blankIdea('i1', Date.UTC(2026, 11, 4, 18, 22)),
  title: 'Thirsty Plant', pitch: 'Snap the soil, get told when to water.',
  transcript: 'so this app, you take a photo of the soil...',
  sections: { summary: 'A camera-first plant helper.', what: ['Plant care app'], who: [], features: ['Soil photo → dryness score', 'One tile per plant'], look: [], questions: ['Outdoor plants too?'] },
  talkMs: 12 * 60000 + 5000,
});

describe('slug', () => {
  it('makes a dated folder name from the title', () => {
    expect(slugify('Thirsty Plant!')).toBe('thirsty-plant');
    expect(folderFor('Thirsty Plant!', new Date(2026, 11, 4))).toBe('2026-12-04-thirsty-plant');
    expect(folderFor('   ', new Date(2026, 11, 4))).toBe('2026-12-04-idea');
  });
  it('keeps folders unique', () => {
    expect(uniqueFolder('a', new Set(['a']))).toBe('a-2');
    expect(uniqueFolder('a', new Set(['a', 'a-2']))).toBe('a-3');
    expect(uniqueFolder('b', new Set(['a']))).toBe('b');
  });
});

describe('handoff markdown', () => {
  it('round-trips sections and header fields', () => {
    const md = ideaMarkdown(idea(), 12);
    const back = parseIdeaMarkdown(md);
    expect(back.sections).toEqual(idea().sections);
    expect(back.meta.title).toBe('Thirsty Plant');
    expect(back.meta.pitch).toBe('Snap the soil, get told when to water.');
    expect(back.meta.minutes).toBe(12);
    expect(back.meta.status).toBe('new');
  });
  it('leaves out empty sections', () => {
    const md = ideaMarkdown(idea(), 12);
    expect(md).not.toContain("## Who it's for");
    expect(md).toContain('## Key features\n- Soil photo → dryness score\n- One tile per plant');
  });
  it('lists images in the header', () => {
    const i = { ...idea(), photos: [{ id: 'p', marked: 'data:,', orig: 'data:,' }] };
    expect(parseIdeaMarkdown(ideaMarkdown(i, 1)).meta.images).toEqual(['images/01.jpg']);
  });
  it('writes the raw transcript', () => {
    expect(transcriptMarkdown(idea())).toContain('so this app, you take a photo');
  });
  it('updates the index newest first, replacing by folder', () => {
    const a = { folder: 'a', title: 'A', pitch: '', minutes: 1, sentAt: 1 };
    const b = { folder: 'b', title: 'B', pitch: '', minutes: 2, sentAt: 2 };
    expect(updateIndex([a], b).map((e) => e.folder)).toEqual(['b', 'a']);
    expect(updateIndex([b, a], { ...a, title: 'A2', sentAt: 3 }).map((e) => e.title)).toEqual(['A2', 'B']);
  });
});
