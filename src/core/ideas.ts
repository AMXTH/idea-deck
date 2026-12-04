import { create } from 'zustand';
import { idbGet, idbSet } from './idb';
import { blankIdea, priorityOf, type Idea } from './idea';

const KEY = 'ideas.v1';
const newId = () => `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

type S = {
  ideas: Idea[]; loaded: boolean;
  load(): Promise<void>;
  create(): Idea;
  update(id: string, patch: Partial<Idea>): void;
  appendTranscript(id: string, text: string): void;
  addTalk(id: string, ms: number): void;
  remove(id: string): void;
  restore(idea: Idea): void;
  markSent(id: string, folder: string): void;
};

const touch = (i: Idea, patch: Partial<Idea>): Idea => ({ ...i, ...patch, updatedAt: Date.now() });

export const useIdeas = create<S>()((set, get) => {
  const map = (id: string, f: (i: Idea) => Idea) => set((s) => ({ ideas: s.ideas.map((i) => (i.id === id ? f(i) : i)) }));
  return {
    ideas: [], loaded: false,
    load: async () => { if (get().loaded) return; const saved = await idbGet<Idea[]>(KEY); set({ ideas: saved ?? [], loaded: true }); },
    create: () => { const i = blankIdea(newId()); set((s) => ({ ideas: [i, ...s.ideas] })); return i; },
    update: (id, patch) => map(id, (i) => touch(i, patch)),
    appendTranscript: (id, text) => map(id, (i) => touch(i, { transcript: [i.transcript, text.trim()].filter(Boolean).join(' ') })),
    addTalk: (id, ms) => map(id, (i) => ({ ...i, talkMs: i.talkMs + ms })),
    remove: (id) => set((s) => ({ ideas: s.ideas.filter((i) => i.id !== id) })),
    restore: (idea) => set((s) => ({ ideas: [idea, ...s.ideas.filter((i) => i.id !== idea.id)] })),
    markSent: (id, folder) => map(id, (i) => touch(i, { status: 'sent', folder, sentAt: Date.now(), send: undefined })),
  };
});

// Save every change to the phone (images are too big for localStorage).
let timer: ReturnType<typeof setTimeout> | null = null;
useIdeas.subscribe((s) => {
  if (!s.loaded) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void idbSet(KEY, s.ideas); }, 250);
});

const RANK = { immediate: 0, secondary: 1, distant: 2 } as const;
/** Open ideas, most pressing first: immediate, then secondary, then distant; newest first within each. */
export const openIdeas = (ideas: Idea[]) => ideas.filter((i) => i.status === 'open').sort((a, b) => RANK[priorityOf(a)] - RANK[priorityOf(b)] || b.updatedAt - a.updatedAt);
