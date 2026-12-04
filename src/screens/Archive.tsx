import { useEffect, useState } from 'react';
import { Pad, Icon, Counter, PRIORITY_LOOK } from '../hw';
import { useSettings } from '../core/settings';
import { useIdeas } from '../core/ideas';
import { useToast } from '../core/toast';
import { go } from '../core/route';
import { listArchive, loadIdea, rehash, setPriority } from '../core/ideasRepo';
import { parseIdeaMarkdown, type IndexEntry } from '../core/format';
import { LIST_SECTIONS, PRIORITIES, type Priority, type Sections } from '../core/idea';

type Loaded = { sections: Sections; transcript: string } | 'loading' | 'failed';

/** Sent ideas, newest first. Each row folds open (one at a time) to show its summary; Re-hash brings it back to the recorder. */
export function Archive({ list = listArchive, load = loadIdea, setP = setPriority }: { list?: typeof listArchive; load?: (folder: string, repo: string, token: string) => Promise<{ markdown: string; transcript: string }>; setP?: typeof setPriority }) {
  const { ghToken, ideasRepo } = useSettings();
  const restore = useIdeas((s) => s.restore);
  const toast = useToast((s) => s.show);
  const [entries, setEntries] = useState<IndexEntry[] | 'loading' | 'failed'>('loading');
  const [open, setOpen] = useState<string | null>(null);
  const [cache, setCache] = useState<Record<string, Loaded>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = () => {
    if (!ghToken) { setEntries('failed'); return; }
    setEntries('loading');
    list(ideasRepo, ghToken).then((e) => setEntries([...e].sort((a, b) => b.sentAt - a.sentAt)), () => setEntries('failed'));
  };
  useEffect(refresh, [ghToken, ideasRepo]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (e: IndexEntry) => {
    if (open === e.folder) { setOpen(null); return; }
    setOpen(e.folder);
    if (cache[e.folder] && cache[e.folder] !== 'failed') return;
    setCache((c) => ({ ...c, [e.folder]: 'loading' }));
    load(e.folder, ideasRepo, ghToken).then(
      ({ markdown, transcript }) => setCache((c) => ({ ...c, [e.folder]: { sections: parseIdeaMarkdown(markdown).sections, transcript } })),
      () => setCache((c) => ({ ...c, [e.folder]: 'failed' })),
    );
  };

  /** Click a sent idea's sticker round; it shows the new setting at once and puts it back if GitHub refuses. */
  const turn = async (e: IndexEntry) => {
    const from = e.priority ?? 'secondary';
    const to: Priority = PRIORITIES[(PRIORITIES.indexOf(from) + 1) % 3];
    const swap = (p: Priority) => setEntries((l) => (Array.isArray(l) ? l.map((x) => (x.folder === e.folder ? { ...x, priority: p } : x)) : l));
    swap(to);
    try { await setP(e.folder, to, ideasRepo, ghToken); }
    catch { swap(from); toast({ msg: 'Couldn’t save that change. Check your connection.', tone: 'bad' }); }
  };

  const doRehash = async (e: IndexEntry) => {
    setBusy(e.folder);
    try { const idea = await rehash(e, ideasRepo, ghToken); restore(idea); go(`#rec/${idea.id}`); }
    catch { toast({ msg: 'Couldn’t fetch that idea. Check your connection.', tone: 'bad' }); }
    finally { setBusy(null); }
  };

  return (
    <div className="screen archive">
      <div className="bar">
        <Pad label="Back to settings" onPress={() => go('#settings')}><Icon name="back" /></Pad>
        <div className="title">Archive<small>{ideasRepo}</small></div>
        <Pad label="Refresh" onPress={refresh}><Icon name="replay" /></Pad>
      </div>
      {entries === 'loading' && <p className="note">Fetching sent ideas…</p>}
      {entries === 'failed' && <p className="note">{ghToken ? 'Couldn’t reach GitHub. Try refresh.' : 'Add a GitHub token in Settings to see sent ideas.'}</p>}
      {Array.isArray(entries) && !entries.length && <p className="note">Nothing sent yet. Ideas land here after you hold Send.</p>}
      {Array.isArray(entries) && (
        <div className="arc-list">
          {entries.map((e) => {
            const isOpen = open === e.folder, got = cache[e.folder];
            return (
              <div key={e.folder} className={`arc ${isOpen ? 'open' : ''}`} style={{ position: 'relative' }}>
                <button type="button" className="arc-head" aria-expanded={isOpen} onClick={() => toggle(e)}>
                  <span className="arc-t"><b>{e.title || 'Untitled idea'}</b><small>{new Date(e.sentAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</small></span>
                  <Counter value={e.minutes} small />
                  <span className="arc-chev" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                </button>
                {(() => { const p = e.priority ?? 'secondary', L = PRIORITY_LOOK[p]; return (
                  <button type="button" className="sticker arc-sticker" data-p={p} style={{ ['--c' as string]: L.color }}
                    aria-label={`Priority of ${e.title || 'Untitled idea'}: ${L.name.split(',')[0]}`} onClick={() => void turn(e)}><Icon name={L.icon} /></button>
                ); })()}
                {isOpen && (
                  <div className="arc-body paper">
                    {e.pitch && <p className="pitch">{e.pitch}</p>}
                    {got === 'loading' && <p>Loading…</p>}
                    {got === 'failed' && <p>Couldn’t load this one.</p>}
                    {got && typeof got === 'object' && <>
                      {got.sections.summary && <><h4>Summary</h4><p>{got.sections.summary}</p></>}
                      {LIST_SECTIONS.filter((x) => got.sections[x.key].length).map((x) => (
                        <section key={x.key}><h4>{x.label}</h4><ul>{got.sections[x.key].map((l, i) => <li key={i}>{l}</li>)}</ul></section>
                      ))}
                      {got.transcript && <details className="said"><summary>What you said</summary><p>{got.transcript}</p></details>}
                    </>}
                    <button type="button" className="newbtn sm" disabled={busy === e.folder} onClick={() => void doRehash(e)}><i />{busy === e.folder ? 'Fetching…' : 'Re-hash on the recorder'}</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
