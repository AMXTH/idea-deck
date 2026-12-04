import { useEffect, useState } from 'react';

export type Route = { name: 'auto' } | { name: 'deck' } | { name: 'rec'; id?: string } | { name: 'settings' } | { name: 'archive' };

export function parseHash(h: string): Route {
  const [name, id] = h.replace(/^#/, '').split('/');
  if (name === 'deck') return { name: 'deck' };
  if (name === 'rec') return { name: 'rec', id: id || undefined };
  if (name === 'settings') return { name: 'settings' };
  if (name === 'archive') return { name: 'archive' };
  return { name: 'auto' };
}

export const go = (hash: string, replace = false) => {
  if (replace) history.replaceState(null, '', hash); else location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

export function useRoute(): Route {
  const [r, setR] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setR(parseHash(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}
