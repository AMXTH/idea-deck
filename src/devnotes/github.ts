import type { Note } from './store';

export const REPO = 'AMXTH/idea-deck';

export function issueBody(n: Note): string {
  return [
    n.text,
    '',
    `— ${n.tag} · ${new Date(n.at).toISOString()}`,
    '',
    '```json',
    JSON.stringify(n.context, null, 2),
    '```',
  ].join('\n');
}

const titleOf = (n: Note) => n.text.split('\n')[0].trim().slice(0, 60) || `${n.tag} note`;

async function gh<T = unknown>(path: string, method: string, token: string, body: unknown, fetchImpl: typeof fetch): Promise<T> {
  if (!token) throw new Error('No GitHub token set');
  const res = await fetchImpl(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return (await res.json()) as T;
}

/** Commits a screenshot into dev-notes/ (needs the token's Contents permission) and returns a link to it. */
export async function uploadImage(name: string, dataUrl: string, token: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const content = dataUrl.replace(/^data:[^,]*,/, '');
  const data = await gh<{ content: { download_url: string } }>(`/contents/dev-notes/${name}.jpg`, 'PUT', token, { message: `Dev note screenshot ${name}`, content }, fetchImpl);
  return data.content.download_url;
}

export async function sendNote(n: Note, token: string, fetchImpl: typeof fetch = fetch, onLinks?: (links: string[]) => void): Promise<{ issue: number }> {
  const labels = ['dev-note', n.tag, ...(n.priority ? ['high-priority'] : [])];
  let links = n.imageLinks ?? [];
  let imageNote = '';
  if (n.images?.length) {
    try {
      links = [];
      for (let i = 0; i < n.images.length; i++) links.push(await uploadImage(`${n.id}-${i + 1}`, n.images[i], token, fetchImpl));
      onLinks?.(links);
    } catch {
      links = [];
      imageNote = `\n\n_${n.images.length} screenshot(s) could not be uploaded: the token needs the Contents permission (read and write)._`;
    }
  }
  const pics = links.map((u, i) => `![screenshot ${i + 1}](${u})`).join('\n');
  const body = issueBody(n) + (pics ? `\n\n${pics}` : '') + imageNote;
  const data = await gh<{ number: number }>('/issues', 'POST', token, { title: titleOf(n), body, labels }, fetchImpl);
  return { issue: data.number };
}

export const needsUpdate = (n: Note) => !!n.sent && (n.updatedAt ?? 0) > (n.sent.at ?? 0);

export async function updateNoteIssue(n: Note, token: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  if (!n.sent) throw new Error('Note was never sent');
  await gh(`/issues/${n.sent.issue}`, 'PATCH', token, { title: titleOf(n), body: issueBody(n) }, fetchImpl);
  if (n.priority) await gh(`/issues/${n.sent.issue}/labels`, 'POST', token, { labels: ['high-priority'] }, fetchImpl);
}

/** "Nailed it": close the issue as done. */
export async function nailIssue(issue: number, token: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  await gh(`/issues/${issue}/labels`, 'POST', token, { labels: ['nailed'] }, fetchImpl);
  await gh(`/issues/${issue}`, 'PATCH', token, { state: 'closed', state_reason: 'completed' }, fetchImpl);
}

/** "More edits": comment with what to change, keep it open. */
export async function reviseIssue(issue: number, text: string, token: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  await gh(`/issues/${issue}/comments`, 'POST', token, { body: `**More edits requested**\n\n${text}` }, fetchImpl);
  await gh(`/issues/${issue}/labels`, 'POST', token, { labels: ['revise'] }, fetchImpl);
}

export async function sendQueued(notes: Note[], token: string, mark: (id: string, issue: number) => void, fetchImpl: typeof fetch = fetch, onLinks?: (id: string, links: string[]) => void): Promise<{ sent: number; failed?: string }> {
  let sent = 0;
  for (const n of notes.filter((x) => !x.sent || needsUpdate(x)).sort((a, b) => a.at - b.at)) {
    try {
      if (n.sent) {
        await updateNoteIssue(n, token, fetchImpl);
        mark(n.id, n.sent.issue);
      } else {
        const r = await sendNote(n, token, fetchImpl, (links) => onLinks?.(n.id, links));
        mark(n.id, r.issue);
      }
      sent++;
    } catch {
      return { sent, failed: n.id };
    }
  }
  return { sent };
}

export function notesAsText(notes: Note[]): string {
  return notes.map((n) => `## ${n.tag}: ${n.text.split('\n')[0].slice(0, 60)}\n\n${issueBody(n)}`).join('\n\n---\n\n');
}
