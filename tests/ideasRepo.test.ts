import { describe, it, expect } from 'vitest';
import { sendIdea, listArchive, loadIdea, rehash, setPriority } from '../src/core/ideasRepo';
import { ideaMarkdown } from '../src/core/format';
import { blankIdea, type Idea } from '../src/core/idea';

type Call = { method: string; path: string; body?: any };
/** A tiny in-memory GitHub: refs, blobs, trees, commits, contents. */
function fakeGitHub(opts: { empty?: boolean; status?: number; files?: Record<string, string> } = {}) {
  const calls: Call[] = [];
  let empty = !!opts.empty;
  const files: Record<string, string> = { ...(opts.files ?? {}) };
  let n = 0;
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const u = new URL(url); const path = u.pathname.replace(/^\/repos\/o\/r/, ''); const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const json = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
    if (opts.status) return json(opts.status, { message: 'nope' });
    if (path === '/git/ref/heads/main') return empty ? json(409, { message: 'Git Repository is empty.' }) : json(200, { object: { sha: 'c0' } });
    if (path.startsWith('/contents/') && method === 'PUT') { empty = false; files[path.slice(10)] = atob(body.content); return json(201, {}); }
    if (path.startsWith('/contents/') && method === 'GET') {
      const p = decodeURIComponent(path.slice(10));
      if (p in files) return json(200, { content: btoa(unescape(encodeURIComponent(files[p]))), encoding: 'base64' });
      const kids = Object.keys(files).filter((k) => k.startsWith(p + '/'));
      if (kids.length) return json(200, kids.map((k) => ({ name: k.slice(p.length + 1), path: k, type: 'file' })));
      return json(404, { message: 'Not Found' });
    }
    if (path === '/git/commits/c0') return json(200, { tree: { sha: 't0' } });
    if (path === '/git/blobs') return json(201, { sha: `b${++n}` });
    if (path === '/git/trees') return json(201, { sha: 't1' });
    if (path === '/git/commits') return json(201, { sha: 'c1' });
    if (path === '/git/refs/heads/main') return json(200, {});
    return json(404, { message: `unhandled ${method} ${path}` });
  }) as unknown as typeof fetch;
  return { fetchImpl, calls, files };
}

const idea = (): Idea => ({ ...blankIdea('i1', new Date(2026, 11, 4, 18).getTime()), title: 'Thirsty Plant', pitch: 'p', transcript: 'words', talkMs: 12 * 60000,
  sections: { summary: 's', what: [], who: [], features: ['f'], look: [], questions: [] }, photos: [{ id: 'a', marked: 'data:image/jpeg;base64,AAAA', orig: 'data:image/jpeg;base64,BBBB' }] });

describe('ideas repo', () => {
  it('sends an idea as one commit with all its files and the index', async () => {
    const g = fakeGitHub();
    const r = await sendIdea(idea(), 'o/r', 'tok', g.fetchImpl);
    expect(r.folder).toBe('2026-12-04-thirsty-plant');
    const tree = g.calls.find((c) => c.path === '/git/trees')!.body;
    expect(tree.base_tree).toBe('t0');
    expect(tree.tree.map((t: any) => t.path).sort()).toEqual([
      'ideas/2026-12-04-thirsty-plant/idea.md', 'ideas/2026-12-04-thirsty-plant/images/01-orig.jpg', 'ideas/2026-12-04-thirsty-plant/images/01.jpg',
      'ideas/2026-12-04-thirsty-plant/transcript.md', 'ideas/index.json',
    ]);
    expect(g.calls.find((c) => c.path === '/git/commits' && c.method === 'POST')!.body.message).toBe('Idea: Thirsty Plant');
    expect(g.calls.filter((c) => c.path === '/git/commits' && c.method === 'POST')).toHaveLength(1);
  });
  it('re-sends into the same folder', async () => {
    const g = fakeGitHub();
    const r = await sendIdea({ ...idea(), folder: '2026-11-01-old' }, 'o/r', 'tok', g.fetchImpl);
    expect(r.folder).toBe('2026-11-01-old');
  });
  it('picks a new folder when the name is taken by another idea', async () => {
    const g = fakeGitHub({ files: { 'ideas/index.json': JSON.stringify([{ folder: '2026-12-04-thirsty-plant', title: 'x', pitch: '', minutes: 1, sentAt: 1 }]) } });
    const r = await sendIdea(idea(), 'o/r', 'tok', g.fetchImpl);
    expect(r.folder).toBe('2026-12-04-thirsty-plant-2');
  });
  it('bootstraps an empty repository before committing', async () => {
    const g = fakeGitHub({ empty: true });
    await sendIdea(idea(), 'o/r', 'tok', g.fetchImpl);
    expect(g.calls.some((c) => c.method === 'PUT' && c.path === '/contents/README.md')).toBe(true);
    expect(g.calls.some((c) => c.path === '/git/trees')).toBe(true);
  });
  it('reports GitHub errors', async () => {
    await expect(sendIdea(idea(), 'o/r', 'tok', fakeGitHub({ status: 401 }).fetchImpl)).rejects.toThrow('GitHub 401');
    await expect(sendIdea(idea(), 'o/r', '', fakeGitHub().fetchImpl)).rejects.toThrow('No GitHub token');
  });
  it('lists the archive from the index, empty when missing', async () => {
    expect(await listArchive('o/r', 'tok', fakeGitHub().fetchImpl)).toEqual([]);
    const e = { folder: 'f', title: 'T', pitch: 'P', minutes: 3, sentAt: 5 };
    expect(await listArchive('o/r', 'tok', fakeGitHub({ files: { 'ideas/index.json': JSON.stringify([e]) } }).fetchImpl)).toEqual([e]);
  });
  it('loads and re-hashes an archived idea', async () => {
    const md = ideaMarkdown(idea(), 12);
    const g = fakeGitHub({ files: { 'ideas/f/idea.md': md, 'ideas/f/transcript.md': '# Transcript: x\n\n12 minutes of talking.\n\nwords and more\n', 'ideas/f/images/01.jpg': 'M', 'ideas/f/images/01-orig.jpg': 'O' } });
    const l = await loadIdea('f', 'o/r', 'tok', g.fetchImpl);
    expect(l.markdown).toContain('Thirsty Plant');
    const back = await rehash({ folder: 'f', title: 'Thirsty Plant', pitch: 'p', minutes: 12, sentAt: 1 }, 'o/r', 'tok', g.fetchImpl);
    expect(back.folder).toBe('f');
    expect(back.status).toBe('open');
    expect(back.talkMs).toBe(12 * 60000);
    expect(back.transcript).toBe('words and more');
    expect(back.sections.features).toEqual(['f']);
    expect(back.photos).toHaveLength(1);
    expect(back.photos[0].marked.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(back.tidy).toBe('ok');
  });

  it('changes a sent idea\'s priority in idea.md and the index, as one commit', async () => {
    const md = ideaMarkdown({ ...idea(), priority: 'secondary' });
    const index = [{ folder: 'f1', title: 'Thirsty Plant', pitch: 'p', minutes: 12, sentAt: 5, priority: 'secondary' }, { folder: 'f2', title: 'Other', pitch: '', minutes: 1, sentAt: 4 }];
    const g = fakeGitHub({ files: { 'ideas/f1/idea.md': md, 'ideas/index.json': JSON.stringify(index) } });
    await setPriority('f1', 'immediate', 'o/r', 'tok', g.fetchImpl);
    const blobs = g.calls.filter((c) => c.method === 'POST' && c.path === '/git/blobs').map((c) => c.body.content as string);
    expect(blobs.find((b) => b.includes('title:'))).toContain('\npriority: immediate\n');
    expect(blobs.find((b) => b.includes('title:'))).not.toContain('priority: secondary');
    const nextIndex = JSON.parse(blobs.find((b) => b.trim().startsWith('['))!);
    expect(nextIndex.map((e: any) => e.priority)).toEqual(['immediate', undefined]);
    expect(g.calls.filter((c) => c.path === '/git/commits' && c.method === 'POST')).toHaveLength(1);
    expect(g.calls.find((c) => c.path === '/git/commits' && c.method === 'POST')!.body.message).toBe('Priority: Thirsty Plant → immediate');
  });

  it('adds a priority line to idea.md files written before priorities existed', async () => {
    const md = ideaMarkdown(idea()).replace(/\npriority: \w+/, '');
    const g = fakeGitHub({ files: { 'ideas/f1/idea.md': md, 'ideas/index.json': '[]' } });
    await setPriority('f1', 'distant', 'o/r', 'tok', g.fetchImpl);
    const blob = g.calls.filter((c) => c.path === '/git/blobs').map((c) => c.body.content as string).find((b) => b.includes('title:'))!;
    expect(blob).toMatch(/status: new\npriority: distant\n/);
  });
});
