import { useState, type KeyboardEvent } from 'react';
import { useIdeas } from '../core/ideas';
import { LIST_SECTIONS, type Idea, type Sections } from '../core/idea';

type ListKey = (typeof LIST_SECTIONS)[number]['key'];
type Edit = { field: 'title' | 'pitch' | 'summary' } | { field: ListKey; index: number } | null;

/** The organised summary on lined paper. Tap any line to fix it with the keyboard. */
export function SummarySheet({ idea, onRetryTidy }: { idea: Idea; onRetryTidy?: () => void }) {
  const update = useIdeas((s) => s.update);
  const [edit, setEdit] = useState<Edit>(null);
  const [draft, setDraft] = useState('');
  const s = idea.sections;

  const begin = (e: NonNullable<Edit>, value: string) => { setEdit(e); setDraft(value); };
  const setList = (key: ListKey, list: string[]) => update(idea.id, { sections: { ...s, [key]: list } as Sections });
  const commit = () => {
    if (!edit) return;
    const v = draft.trim();
    if (edit.field === 'title' || edit.field === 'pitch') update(idea.id, { [edit.field]: v });
    else if (edit.field === 'summary') update(idea.id, { sections: { ...s, summary: v } });
    else if ('index' in edit) {
      const list = [...s[edit.field]];
      if (v) list[edit.index] = v; else list.splice(edit.index, 1);
      setList(edit.field, list);
    }
    setEdit(null);
  };
  const keys = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit(); } if (e.key === 'Escape') setEdit(null); };
  const is = (f: string, i?: number) => edit && edit.field === f && (i === undefined || ('index' in edit && edit.index === i));
  const input = (multi = false) => multi
    ? <textarea autoFocus className="ln-in" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={keys} />
    : <input autoFocus className="ln-in" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={keys} />;

  const shown = LIST_SECTIONS.filter((x) => s[x.key].length || (edit && edit.field === x.key));
  const hidden = LIST_SECTIONS.filter((x) => !shown.includes(x));
  const blank = !idea.title && !s.summary && !shown.length && !idea.transcript;

  return (
    <div className="paper">
      {idea.tidy === 'pending' && <p className="tidy"><span className="lamp amber pulse" /> Tidying your words…</p>}
      {idea.tidy === 'failed' && <p className="tidy"><span className="lamp red" /> Couldn't tidy this one.{onRetryTidy && <button type="button" onClick={onRetryTidy}>Try again</button>}</p>}
      {blank ? <p className="hint-hand">Press REC and talk it out.<br />The summary writes itself here.</p> : <>
        {is('title') ? input() : <h3 className="ln" onClick={() => begin({ field: 'title' }, idea.title)}>{idea.title || 'Untitled idea'}</h3>}
        {is('pitch') ? input() : <p className="ln pitch" onClick={() => begin({ field: 'pitch' }, idea.pitch)}>{idea.pitch || 'Add a one-line pitch'}</p>}
        <h4>Summary</h4>
        {is('summary') ? input(true) : <p className="ln" onClick={() => begin({ field: 'summary' }, s.summary)}>{s.summary || 'Tap to write a summary'}</p>}
        {shown.map(({ key, label }) => (
          <section key={key}>
            <h4>{label}</h4>
            <ul>
              {s[key].map((line, i) => (
                <li key={i}>
                  {is(key, i) ? <span className="ln-edit">{input()}<button type="button" aria-label="Remove line" className="ln-x" onPointerDown={(e) => { e.preventDefault(); setEdit(null); setList(key, s[key].filter((_, j) => j !== i)); }}>✕</button></span>
                    : <span className="ln" onClick={() => begin({ field: key, index: i }, line)}>{line}</span>}
                </li>
              ))}
            </ul>
            <button type="button" className="ln-add" aria-label={`Add to ${label}`} onClick={() => { setList(key, [...s[key], '']); begin({ field: key, index: s[key].length }, ''); }}>+</button>
          </section>
        ))}
        {hidden.length > 0 && (
          <div className="ln-more">
            
            {hidden.map(({ key, label }) => <button type="button" key={key} onClick={() => { setList(key, ['']); begin({ field: key, index: 0 }, ''); }}>{`+ ${label}`}</button>)}
          </div>
        )}
      </>}
      {idea.transcript && (
        <details className="said">
          <summary>What you said</summary>
          <p>{idea.transcript}</p>
        </details>
      )}
    </div>
  );
}
