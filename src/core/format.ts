import { LIST_SECTIONS, emptySections, minutesOf, priorityOf, type Idea, type Priority, type Sections } from './idea';

export type IndexEntry = { folder: string; title: string; pitch: string; minutes: number; sentAt: number; priority?: Priority };
type Meta = Record<string, string | number | string[]>;

const iso = (t: number) => new Date(t).toISOString().slice(0, 16);
export const imagePath = (i: number, orig = false) => `images/${String(i + 1).padStart(2, '0')}${orig ? '-orig' : ''}.jpg`;

/** idea.md: a small header the sidebar mod reads and edits, then the tidy write-up. */
export function ideaMarkdown(idea: Idea, minutes = minutesOf(idea)): string {
  const head = [
    '---',
    `title: ${JSON.stringify(idea.title || 'Untitled idea')}`,
    `pitch: ${JSON.stringify(idea.pitch)}`,
    'status: new',
    `priority: ${priorityOf(idea)}`,
    `created: ${iso(idea.createdAt)}`,
    `minutes: ${minutes}`,
    `images: [${idea.photos.map((_, i) => imagePath(i)).join(', ')}]`,
    '---',
  ];
  const body = ['', `# ${idea.title || 'Untitled idea'}`, '', `_${idea.pitch}_`, '', '## Summary', idea.sections.summary || '—'];
  for (const { key, label } of LIST_SECTIONS) {
    const items = idea.sections[key];
    if (items.length) body.push('', `## ${label}`, ...items.map((x) => `- ${x}`));
  }
  if (idea.photos.length) body.push('', '## Photos', ...idea.photos.map((_, i) => `![photo ${i + 1}](${imagePath(i)})`));
  body.push('', 'Full transcript: [transcript.md](transcript.md)', '');
  return [...head, ...body].join('\n');
}

export function transcriptMarkdown(idea: Idea): string {
  return `# Transcript: ${idea.title || 'Untitled idea'}\n\n${minutesOf(idea)} minutes of talking.\n\n${idea.transcript.trim()}\n`;
}

function parseValue(v: string): string | number | string[] {
  v = v.trim();
  if (v.startsWith('"')) { try { return JSON.parse(v) as string; } catch { return v.slice(1, -1); } }
  if (v.startsWith('[')) return v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
  if (/^\d+$/.test(v)) return Number(v);
  return v.replace(/\s+#.*$/, '');
}

export function parseIdeaMarkdown(md: string): { meta: Meta; sections: Sections } {
  const meta: Meta = {};
  const m = md.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) for (const line of m[1].split('\n')) { const k = line.indexOf(':'); if (k > 0) meta[line.slice(0, k).trim()] = parseValue(line.slice(k + 1)); }
  const sections = emptySections();
  const rest = m ? md.slice(m[0].length) : md;
  const parts = rest.split(/^## /m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const label = (nl < 0 ? part : part.slice(0, nl)).trim();
    const text = nl < 0 ? '' : part.slice(nl + 1).trim();
    if (label === 'Summary') { sections.summary = text === '—' ? '' : text.split(/\n\nFull transcript:/)[0].trim(); continue; }
    const sec = LIST_SECTIONS.find((s) => s.label === label);
    if (sec) sections[sec.key] = text.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
  }
  return { meta, sections };
}

export function updateIndex(list: IndexEntry[], entry: IndexEntry): IndexEntry[] {
  return [entry, ...list.filter((e) => e.folder !== entry.folder)].sort((a, b) => b.sentAt - a.sentAt);
}
