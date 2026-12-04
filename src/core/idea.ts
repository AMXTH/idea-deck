export type Sections = { summary: string; what: string[]; who: string[]; features: string[]; look: string[]; questions: string[] };
export type Priority = 'immediate' | 'secondary' | 'distant';
/** Knob order, left to right: far off → stewing → right now. */
export const PRIORITIES: Priority[] = ['distant', 'secondary', 'immediate'];
export const priorityOf = (i: { priority?: Priority }): Priority => i.priority ?? 'secondary';
export type Photo = { id: string; marked: string; orig: string };
export type Idea = {
  id: string; title: string; pitch: string; sections: Sections; transcript: string; talkMs: number; photos: Photo[];
  priority: Priority; /** True once the knob has been turned (or confirmed) for this idea. */ prioritySet?: boolean; createdAt: number; updatedAt: number; tidy: 'none' | 'pending' | 'ok' | 'failed';
  send?: { state: 'sending' | 'failed'; error?: string };
  folder?: string; sentAt?: number; status: 'open' | 'sent';
};

export const emptySections = (): Sections => ({ summary: '', what: [], who: [], features: [], look: [], questions: [] });

/** The list sections, in the order they appear on the summary sheet and in idea.md. */
export const LIST_SECTIONS: { key: Exclude<keyof Sections, 'summary'>; label: string }[] = [
  { key: 'what', label: 'What it is' },
  { key: 'who', label: "Who it's for" },
  { key: 'features', label: 'Key features' },
  { key: 'look', label: 'Look & feel' },
  { key: 'questions', label: 'Open questions' },
];

export function blankIdea(id: string, now = Date.now()): Idea {
  return { id, title: '', pitch: '', sections: emptySections(), transcript: '', talkMs: 0, photos: [], priority: 'secondary', createdAt: now, updatedAt: now, tidy: 'none', status: 'open' };
}

export const minutesOf = (i: Pick<Idea, 'talkMs'>) => Math.floor(i.talkMs / 60000);
