import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { Archive } from '../src/screens/Archive';
import { useSettings } from '../src/core/settings';
import type { IndexEntry } from '../src/core/format';

afterEach(cleanup);
beforeEach(() => useSettings.setState({ ghToken: 't', ideasRepo: 'AMXTH/ideas' }));

const entries: IndexEntry[] = [
  { folder: '2026-12-01-thirsty-plant', title: 'Thirsty Plant', pitch: 'Water reminders', minutes: 12, sentAt: Date.UTC(2026, 11, 1) },
  { folder: '2026-12-02-nap-timer', title: 'Nap Timer', pitch: 'Short naps', minutes: 3, sentAt: Date.UTC(2026, 11, 2) },
];
const list = async () => entries;
const load = async (folder: string) => ({ markdown: `---\ntitle: "x"\n---\n\n## Summary\n\nSummary of ${folder}\n`, transcript: `said ${folder}` });

describe('archive', () => {
  it('lists sent ideas, all collapsed', async () => {
    const { findAllByRole } = render(<Archive list={list} load={load} />);
    const rows = await findAllByRole('button', { expanded: false });
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining('Nap Timer'), expect.stringContaining('Thirsty Plant')]);
  });

  it('opens one row at a time and loads its summary', async () => {
    const { findByRole, findByText, getByRole, queryByText } = render(<Archive list={list} load={load} />);
    fireEvent.click(await findByRole('button', { name: /^Thirsty Plant/ }));
    expect(await findByText('Summary of 2026-12-01-thirsty-plant')).toBeTruthy();
    fireEvent.click(getByRole('button', { name: /^Nap Timer/ }));
    expect(await findByText('Summary of 2026-12-02-nap-timer')).toBeTruthy();
    expect(queryByText('Summary of 2026-12-01-thirsty-plant')).toBeNull();
    expect(getByRole('button', { name: /^Thirsty Plant/ }).getAttribute('aria-expanded')).toBe('false');
  });
});

describe('archive priority', () => {
  it('tapping a row\'s sticker clicks its priority round and saves it', async () => {
    const saved: [string, string][] = [];
    const setP = async (folder: string, p: string) => { saved.push([folder, p]); };
    const { findByRole } = render(<Archive list={list} load={load} setP={setP as any} />);
    const sticker = await findByRole('button', { name: /priority of thirsty plant/i });
    fireEvent.click(sticker);
    expect(saved).toEqual([['2026-12-01-thirsty-plant', 'immediate']]);
    expect((await findByRole('button', { name: /priority of thirsty plant: immediate/i }))).toBeTruthy();
  });
});
