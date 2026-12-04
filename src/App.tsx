import { useEffect } from 'react';
import { Deck } from './screens/Deck';
import { Recorder } from './screens/Recorder';
import { Settings } from './screens/Settings';
import { Archive } from './screens/Archive';
import { NotesTab } from './devnotes/NotesTab';
import { openIdeas, useIdeas } from './core/ideas';
import { useToast } from './core/toast';
import { go, useRoute } from './core/route';
import './styles/recorder.css';
import './styles/deck.css';

function Toaster() {
  const { toast, clear } = useToast();
  if (!toast) return null;
  return (
    <div className={`toast ${toast.tone ?? ''}`} role="status">
      {toast.tone && <span className={`lamp ${toast.tone === 'good' ? 'green' : 'red'}`} />}
      <span>{toast.msg}</span>
      {toast.action && <button type="button" onClick={() => { toast.action!.run(); clear(); }}>{toast.action.label}</button>}
    </div>
  );
}

export function App() {
  const loaded = useIdeas((s) => s.loaded);
  const load = useIdeas((s) => s.load);
  const route = useRoute();
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (loaded && route.name === 'auto') go(openIdeas(useIdeas.getState().ideas).length ? '#deck' : '#rec', true);
  }, [loaded, route.name]);

  if (!loaded) return <div className="screen" />;
  const auto = route.name === 'auto' ? (openIdeas(useIdeas.getState().ideas).length ? 'deck' : 'rec') : route.name;
  return (
    <>
      {auto === 'deck' && <Deck />}
      {auto === 'rec' && <Recorder id={route.name === 'rec' ? route.id : undefined} />}
      {auto === 'settings' && <Settings />}
      {auto === 'archive' && <Archive />}
      <NotesTab />
      <Toaster />
    </>
  );
}
