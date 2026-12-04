import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type NoteTag = 'bug' | 'idea' | 'question';
export type Note = {
  id: string;
  text: string;
  tag: NoteTag;
  at: number;
  context: { route: string; screen: string; idea?: { id: string; title: string; minutes: number }; ua: string; viewport: string };
  sent?: { issue: number; at?: number };
  priority?: boolean;
  updatedAt?: number;
  /** Follow-up on a reviewed edit (issue number). */
  re?: number;
  /** Marked-up screenshots (JPEG data URLs) until sent; then their links on GitHub. */
  images?: string[];
  imageLinks?: string[];
  archived?: boolean;
};

type NotesState = {
  notes: Note[];
  add(n: Note): void;
  markSent(id: string, issue: number): void;
  remove(id: string): void;
  edit(id: string, patch: Partial<Pick<Note, 'text' | 'tag' | 'priority'>>): void;
  archive(id: string, archived: boolean): void;
  setImageLinks(id: string, links: string[]): void;
};

const storage = createJSONStorage(() => {
  try {
    localStorage.setItem('idea-deck.probe', '1');
    localStorage.removeItem('idea-deck.probe');
    return {
      getItem: (k: string) => localStorage.getItem(k),
      setItem: (k: string, v: string) => {
        try {
          localStorage.setItem(k, v);
        } catch {
          /* storage full: keep working from memory */
        }
      },
      removeItem: (k: string) => localStorage.removeItem(k),
    };
  } catch {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  }
});

export const useNotes = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      add: (n) => set((s) => ({ notes: [n, ...s.notes].slice(0, 500) })),
      markSent: (id, issue) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, sent: { issue, at: Date.now() } } : n)) })),
      archive: (id, archived) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, archived } : n)) })),
      // Once uploaded, keep only the links so the device doesn't fill up with images.
      setImageLinks: (id, links) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, imageLinks: links, images: undefined } : n)) })),
      edit: (id, patch) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)) })),
      remove: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
    }),
    { name: 'idea-deck.notes.v1', storage },
  ),
);
