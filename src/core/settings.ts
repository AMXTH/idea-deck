import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Table = 'charcoal' | 'milk';
type S = { table: Table; haptics: boolean; ghToken: string; claudeKey: string; ideasRepo: string; set(p: Partial<Omit<S, 'set'>>): void };

export const useSettings = create<S>()(persist((set) => ({
  table: 'charcoal', haptics: true, ghToken: '', claudeKey: '', ideasRepo: 'AMXTH/ideas', set: (p) => set(p),
}), { name: 'idea-deck.settings.v1' }));

/** Charcoal (default) or milky white table under the gadgets. */
export function applyTable(t: Table) {
  document.documentElement.dataset.surface = t === 'milk' ? 'milk' : 'charcoal';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'milk' ? '#e4e3df' : '#202224');
}
