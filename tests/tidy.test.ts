import { describe, it, expect, vi } from 'vitest';
import { buildTidyBody, parseTidy, tidyIdea, TIDY_MODEL } from '../src/core/tidy';
import { blankIdea } from '../src/core/idea';

const good = { title: 'Thirsty Plant', pitch: 'Snap the soil, get told when to water.', summary: 'A plant helper.', what: ['Plant care app'], who: ['Me'], features: ['Soil photo'], look: [], questions: ['Outdoor too?'] };
const reply = (text: string, extra: Record<string, unknown> = {}) => ({
  id: 'msg_1', type: 'message', role: 'assistant', model: TIDY_MODEL, stop_reason: 'end_turn', stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'text', text }], ...extra,
});
const fakeFetch = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

describe('tidy', () => {
  it('asks the small model for structured output and includes current edits', () => {
    const b = buildTidyBody('the words', { title: 'T', pitch: 'P', sections: { summary: 'S', what: [], who: [], features: ['edited feature'], look: [], questions: [] } }) as any;
    expect(b.model).toBe('claude-haiku-5-5');
    expect(b.output_config.format.type).toBe('json_schema');
    expect(JSON.stringify(b.messages)).toContain('edited feature');
    expect(JSON.stringify(b.messages)).toContain('the words');
  });
  it('parses JSON even when wrapped in prose or fences', () => {
    expect(parseTidy('Here:\n```json\n' + JSON.stringify(good) + '\n```').title).toBe('Thirsty Plant');
    expect(parseTidy(JSON.stringify(good)).sections.features).toEqual(['Soil photo']);
  });
  it('rejects prose and wrong shapes', () => {
    expect(() => parseTidy('Sure! here you go')).toThrow();
    expect(() => parseTidy(JSON.stringify({ ...good, features: 'one' }))).toThrow();
  });
  it('sends the key with browser access and returns the tidy result', async () => {
    const f = fakeFetch(200, reply(JSON.stringify(good)));
    const r = await tidyIdea({ ...blankIdea('x'), transcript: 'words' }, 'sk-test', f as unknown as typeof fetch);
    expect(r.tidy).toBe('ok');
    expect(r.title).toBe('Thirsty Plant');
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    const h = init.headers as { get(k: string): string | null };
    expect(h.get('authorization')).toBe('Bearer sk-test');
    expect(h.get('anthropic-dangerous-direct-browser-access')).toBe('true');
  });
  it('falls back to the transcript when the call fails', async () => {
    const r = await tidyIdea({ ...blankIdea('x'), transcript: 'my raw words' }, 'sk-test', fakeFetch(500, { type: 'error', error: { type: 'api_error', message: 'boom' } }) as unknown as typeof fetch);
    expect(r.tidy).toBe('failed');
    expect(r.sections?.summary).toBe('my raw words');
  });
  it('treats a refusal as a failure', async () => {
    const r = await tidyIdea({ ...blankIdea('x'), transcript: 'w' }, 'k', fakeFetch(200, reply('', { stop_reason: 'refusal', content: [] })) as unknown as typeof fetch);
    expect(r.tidy).toBe('failed');
  });
  it('does not call out without a key', async () => {
    const f = fakeFetch(200, reply('{}'));
    const r = await tidyIdea({ ...blankIdea('x'), transcript: 'w' }, '', f as unknown as typeof fetch);
    expect(r.tidy).toBe('failed');
    expect(f).not.toHaveBeenCalled();
  });
});
