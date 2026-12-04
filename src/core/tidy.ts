import Anthropic from '@anthropic-ai/sdk';
import { emptySections, type Idea, type Sections } from './idea';

export const TIDY_MODEL = 'claude-haiku-5-5';
export type Tidied = { title: string; pitch: string; sections: Sections };

const LIST_KEYS = ['what', 'who', 'features', 'look', 'questions'] as const;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'pitch', 'summary', ...LIST_KEYS],
  properties: {
    title: { type: 'string', description: 'Short name for the app idea, 1-4 words.' },
    pitch: { type: 'string', description: 'One line saying what it is.' },
    summary: { type: 'string', description: 'Two to four plain sentences on what was described.' },
    what: { type: 'array', items: { type: 'string' }, description: 'The kind of app and the core thing it does.' },
    who: { type: 'array', items: { type: 'string' }, description: 'Who uses it and when.' },
    features: { type: 'array', items: { type: 'string' }, description: 'One short line per feature mentioned.' },
    look: { type: 'array', items: { type: 'string' }, description: 'Style, mood or references mentioned.' },
    questions: { type: 'array', items: { type: 'string' }, description: 'Unsure points, contradictions, loose ends.' },
  },
};

const SYSTEM = `You organize a person's spoken notes about ONE new app idea into a short, itemized summary they can review on a phone.
Rules:
- Use only what they said. Arrange, merge and shorten; never add features, audiences or styles they did not mention.
- They ramble: drop repeats and filler. When they change their mind, keep their latest version.
- Put real contradictions, things they were unsure about, and anything you can't place under "questions".
- Keep each list item to one short line in plain words. Leave a list empty if they said nothing for it.
- If a current summary is given, it contains their own edits: keep every edited line unless the new words clearly replace it, and add what the new words bring.`;

export function buildTidyBody(transcript: string, current?: Tidied): Anthropic.MessageCreateParamsNonStreaming {
  const parts = [`<transcript>\n${transcript.trim()}\n</transcript>`];
  if (current) parts.unshift(`<current_summary>\n${JSON.stringify({ title: current.title, pitch: current.pitch, ...current.sections })}\n</current_summary>`);
  return {
    model: TIDY_MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [{ role: 'user', content: parts.join('\n\n') }],
  };
}

const strList = (v: unknown, k: string): string[] => {
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) throw new Error(`Bad ${k}`);
  return (v as string[]).map((s) => s.trim()).filter(Boolean);
};

export function parseTidy(text: string): Tidied {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('No JSON in reply');
  const o = JSON.parse(text.slice(a, b + 1)) as Record<string, unknown>;
  if (typeof o.title !== 'string' || typeof o.pitch !== 'string' || typeof o.summary !== 'string') throw new Error('Bad shape');
  const sections = emptySections();
  sections.summary = o.summary.trim();
  for (const k of LIST_KEYS) sections[k] = strList(o[k], k);
  return { title: o.title.trim(), pitch: o.pitch.trim(), sections };
}

/** Never throws: on any failure the idea keeps its words, with the raw transcript as the summary if it had none. */
export async function tidyIdea(idea: Idea, key: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<Partial<Idea>> {
  const failed = (): Partial<Idea> => ({ tidy: 'failed', ...(idea.sections.summary ? {} : { sections: { ...idea.sections, summary: idea.transcript.trim() } }) });
  if (!key || !idea.transcript.trim()) return failed();
  const hasCurrent = !!(idea.title || idea.sections.summary || idea.sections.features.length) && idea.tidy === 'ok';
  try {
    const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, fetch: fetchImpl, maxRetries: 0, timeout: 60_000 });
    const res = await client.messages.create(buildTidyBody(idea.transcript, hasCurrent ? { title: idea.title, pitch: idea.pitch, sections: idea.sections } : undefined));
    if (res.stop_reason === 'refusal') return failed();
    const text = res.content.map((c) => (c.type === 'text' ? c.text : '')).join('');
    return { ...parseTidy(text), tidy: 'ok' };
  } catch {
    return failed();
  }
}
