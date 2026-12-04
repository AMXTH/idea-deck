import { create } from 'zustand';

type Toast = { msg: string; tone?: 'good' | 'bad'; action?: { label: string; run: () => void } };
type S = { toast: Toast | null; show(t: Toast, ms?: number): void; clear(): void };
let timer: ReturnType<typeof setTimeout> | null = null;

/** One toast at a time, bottom of the screen. */
export const useToast = create<S>()((set) => ({
  toast: null,
  show: (t, ms = 4000) => { if (timer) clearTimeout(timer); set({ toast: t }); timer = setTimeout(() => set({ toast: null }), ms); },
  clear: () => { if (timer) clearTimeout(timer); set({ toast: null }); },
}));
