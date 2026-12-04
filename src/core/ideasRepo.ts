import { ideaMarkdown, transcriptMarkdown, parseIdeaMarkdown, updateIndex, imagePath, type IndexEntry } from './format';
import { folderFor, uniqueFolder } from './slug';
import { blankIdea, minutesOf, priorityOf, PRIORITIES, type Idea, type Priority } from './idea';

const BRANCH = 'main';

function b64utf8(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function fromB64utf8(b: string): string {
  const bin = atob(b.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
const dataPayload = (dataUrl: string) => dataUrl.replace(/^data:[^,]*,/, '');

class GitHubError extends Error { constructor(public status: number) { super(`GitHub ${status}`); } }

function client(repo: string, token: string, fetchImpl: typeof fetch) {
  if (!token) throw new Error('No GitHub token set');
  return async function gh<T = any>(path: string, method = 'GET', body?: unknown, ok404 = false): Promise<T | null> {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (ok404 && res.status === 404) return null;
    if (!res.ok) throw new GitHubError(res.status);
    return (await res.json()) as T;
  };
}

async function readText(gh: ReturnType<typeof client>, path: string): Promise<string | null> {
  const f = await gh<{ content: string }>(`/contents/${path}?ref=${BRANCH}`, 'GET', undefined, true);
  return f ? fromB64utf8(f.content) : null;
}

export async function listArchive(repo: string, token: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<IndexEntry[]> {
  const gh = client(repo, token, fetchImpl);
  try {
    const t = await readText(gh, 'ideas/index.json');
    return t ? (JSON.parse(t) as IndexEntry[]) : [];
  } catch (e) {
    if (e instanceof GitHubError && e.status === 409) return []; // empty repository
    throw e;
  }
}

/** Sends the idea as ONE commit: idea.md, transcript.md, images, and the updated ideas/index.json. */
export async function sendIdea(idea: Idea, repo: string, token: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<{ folder: string }> {
  const gh = client(repo, token, fetchImpl);
  let ref: { object: { sha: string } } | null;
  try { ref = await gh(`/git/ref/heads/${BRANCH}`); } catch (e) {
    if (!(e instanceof GitHubError && e.status === 409)) throw e;
    await gh('/contents/README.md', 'PUT', { message: 'Start the ideas inbox', content: b64utf8('# Ideas\n\nNew app ideas sent from Idea Deck. One folder per idea under `ideas/`.\n') });
    ref = await gh(`/git/ref/heads/${BRANCH}`);
  }
  const parent = ref!.object.sha;
  const base = await gh<{ tree: { sha: string } }>(`/git/commits/${parent}`);
  const indexText = await readText(gh, 'ideas/index.json');
  const index: IndexEntry[] = indexText ? JSON.parse(indexText) : [];
  const folder = idea.folder ?? uniqueFolder(folderFor(idea.title, new Date(idea.createdAt)), new Set(index.map((e) => e.folder)));
  const dir = `ideas/${folder}`;
  const blob = async (content: string, encoding: 'utf-8' | 'base64') => (await gh<{ sha: string }>('/git/blobs', 'POST', { content, encoding }))!.sha;
  const entries: { path: string; sha: string }[] = [];
  entries.push({ path: `${dir}/idea.md`, sha: await blob(ideaMarkdown(idea), 'utf-8') });
  entries.push({ path: `${dir}/transcript.md`, sha: await blob(transcriptMarkdown(idea), 'utf-8') });
  for (let i = 0; i < idea.photos.length; i++) {
    entries.push({ path: `${dir}/${imagePath(i)}`, sha: await blob(dataPayload(idea.photos[i].marked), 'base64') });
    entries.push({ path: `${dir}/${imagePath(i, true)}`, sha: await blob(dataPayload(idea.photos[i].orig), 'base64') });
  }
  const next = updateIndex(index, { folder, title: idea.title || 'Untitled idea', pitch: idea.pitch, minutes: minutesOf(idea), sentAt: Date.now(), priority: priorityOf(idea) });
  entries.push({ path: 'ideas/index.json', sha: await blob(JSON.stringify(next, null, 2) + '\n', 'utf-8') });
  const tree = await gh<{ sha: string }>('/git/trees', 'POST', { base_tree: base!.tree.sha, tree: entries.map((e) => ({ ...e, mode: '100644', type: 'blob' })) });
  const commit = await gh<{ sha: string }>('/git/commits', 'POST', { message: `Idea: ${idea.title || 'Untitled idea'}`, tree: tree!.sha, parents: [parent] });
  await gh(`/git/refs/heads/${BRANCH}`, 'PATCH', { sha: commit!.sha });
  return { folder };
}

export async function loadIdea(folder: string, repo: string, token: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<{ markdown: string; transcript: string }> {
  const gh = client(repo, token, fetchImpl);
  const [markdown, transcript] = await Promise.all([readText(gh, `ideas/${folder}/idea.md`), readText(gh, `ideas/${folder}/transcript.md`)]);
  return { markdown: markdown ?? '', transcript: stripTranscript(transcript ?? '') };
}

const stripTranscript = (t: string) => t.replace(/^# Transcript:.*\n+/, '').replace(/^\d+ minutes of talking\.\n+/, '').trim();

/** Brings an archived idea back to the deck, ready to keep talking; sending again updates the same folder. */
export async function rehash(entry: IndexEntry, repo: string, token: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<Idea> {
  const gh = client(repo, token, fetchImpl);
  const { markdown, transcript } = await loadIdea(entry.folder, repo, token, fetchImpl);
  const { meta, sections } = parseIdeaMarkdown(markdown);
  const imgs = Array.isArray(meta.images) ? meta.images : [];
  const photos = [];
  for (let i = 0; i < imgs.length; i++) {
    const m = await gh<{ content: string }>(`/contents/ideas/${entry.folder}/${imagePath(i)}?ref=${BRANCH}`, 'GET', undefined, true);
    const o = await gh<{ content: string }>(`/contents/ideas/${entry.folder}/${imagePath(i, true)}?ref=${BRANCH}`, 'GET', undefined, true);
    if (m) photos.push({ id: `p${i}${Date.now().toString(36)}`, marked: `data:image/jpeg;base64,${m.content.replace(/\s/g, '')}`, orig: `data:image/jpeg;base64,${(o ?? m).content.replace(/\s/g, '')}` });
  }
  const created = typeof meta.created === 'string' ? Date.parse(meta.created + 'Z') : Date.now();
  return {
    ...blankIdea(`i${Date.now().toString(36)}`, Number.isFinite(created) ? created : Date.now()),
    title: String(meta.title ?? entry.title), pitch: String(meta.pitch ?? entry.pitch), sections, transcript,
    talkMs: (typeof meta.minutes === 'number' ? meta.minutes : entry.minutes) * 60000,
    priority: PRIORITIES.includes(meta.priority as Priority) ? (meta.priority as Priority) : entry.priority ?? 'secondary',
    prioritySet: true, photos, folder: entry.folder, tidy: 'ok', updatedAt: Date.now(),
  };
}

/** Writes `files` (path → text) on top of main as ONE commit. */
async function commitText(gh: ReturnType<typeof client>, files: Record<string, string>, message: string) {
  const ref = await gh<{ object: { sha: string } }>(`/git/ref/heads/${BRANCH}`);
  const parent = ref!.object.sha;
  const base = await gh<{ tree: { sha: string } }>(`/git/commits/${parent}`);
  const tree = [];
  for (const [path, content] of Object.entries(files)) {
    const b = await gh<{ sha: string }>('/git/blobs', 'POST', { content, encoding: 'utf-8' });
    tree.push({ path, sha: b!.sha, mode: '100644', type: 'blob' });
  }
  const t = await gh<{ sha: string }>('/git/trees', 'POST', { base_tree: base!.tree.sha, tree });
  const c = await gh<{ sha: string }>('/git/commits', 'POST', { message, tree: t!.sha, parents: [parent] });
  await gh(`/git/refs/heads/${BRANCH}`, 'PATCH', { sha: c!.sha });
}

/** Changes a sent idea's priority: the `priority:` line in its idea.md and its entry in ideas/index.json, in one commit. */
export async function setPriority(folder: string, priority: Priority, repo: string, token: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<void> {
  const gh = client(repo, token, fetchImpl);
  const md = await readText(gh, `ideas/${folder}/idea.md`);
  if (md === null) throw new Error(`No idea.md in ${folder}`);
  const head = md.match(/^---\n[\s\S]*?\n---/);
  if (!head) throw new Error('idea.md has no header');
  const newHead = /\npriority:.*/.test(head[0])
    ? head[0].replace(/\npriority:.*/, `\npriority: ${priority}`)
    : /\nstatus:.*/.test(head[0]) ? head[0].replace(/(\nstatus:.*)/, `$1\npriority: ${priority}`) : head[0].replace(/\n---$/, `\npriority: ${priority}\n---`);
  const indexText = await readText(gh, 'ideas/index.json');
  const index: IndexEntry[] = indexText ? JSON.parse(indexText) : [];
  const next = index.map((e) => (e.folder === folder ? { ...e, priority } : e));
  const title = index.find((e) => e.folder === folder)?.title ?? folder;
  await commitText(gh, { [`ideas/${folder}/idea.md`]: newHead + md.slice(head[0].length), 'ideas/index.json': JSON.stringify(next, null, 2) + '\n' }, `Priority: ${title} → ${priority}`);
}
