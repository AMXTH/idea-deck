import { useRef, useState } from 'react';
import './notes.css';
import { useNotes, type Note, type NoteTag } from './store';
import { sendQueued, notesAsText, needsUpdate, nailIssue, reviseIssue } from './github';
import { REVIEWS, reviewKey, type ReviewItem } from './reviews';
import { Markup } from '../screens/Markup';
import { useSettings } from '../core/settings';
import { useIdeas } from '../core/ideas';
import { parseHash } from '../core/route';
import { minutesOf } from '../core/idea';
import { Pad, Icon, type IconName } from '../hw';

const TAGS: { tag: NoteTag; icon: IconName; label: string }[] = [
  { tag: 'bug', icon: 'bug', label: 'Bug' }, { tag: 'idea', icon: 'bulb', label: 'Idea' }, { tag: 'question', icon: 'question', label: 'Question' },
];
const tagIcon = (t: NoteTag): IconName => TAGS.find((x) => x.tag === t)!.icon;
type Verdict = 'nailed' | 'revise';
function useReviewed() {
  const read = () => { try { return JSON.parse(localStorage.getItem('idea-deck.reviews.v1') ?? '{}'); } catch { return {}; } };
  const [map, setMap] = useState<Record<string, Verdict>>(read);
  const set = (key: string, v: Verdict) => { const next = { ...map, [key]: v }; setMap(next); try { localStorage.setItem('idea-deck.reviews.v1', JSON.stringify(next)); } catch { /* memory */ } };
  return { map, set };
}

/** What the owner is looking at when they write an app note: the screen and the idea on it. */
export function probeContext(ideas: { id: string; title: string; talkMs: number }[], hash = location.hash): Note['context'] {
  const r = parseHash(hash);
  const i = r.name === 'rec' && r.id ? ideas.find((x) => x.id === r.id) : undefined;
  return { route: hash || '#', screen: r.name, ...(i ? { idea: { id: i.id, title: i.title, minutes: minutesOf(i) } } : {}), ua: navigator.userAgent, viewport: `${innerWidth}x${innerHeight}` };
}

/** Dev tools (app notes, kept apart from ideas): a clipboard that slides in from the right edge. Notes, edits to review, ratings. */
export function NotesTab() {
  const [open, setOpen] = useState(false);
  const notes = useNotes((s) => s.notes);
  const reviewed = useReviewed();
  const badge = notes.filter((n) => !n.archived && (!n.sent || needsUpdate(n))).length + REVIEWS.filter((r) => !reviewed.map[reviewKey(r)]).length;
  return (
    <>
      {!open && <button className="nt-tab" aria-label="Dev notes" onClick={() => setOpen(true)}><Icon name="pencil" size={18} />{badge > 0 && <b>{badge}</b>}</button>}
      {open && <Panel onClose={() => setOpen(false)} reviewed={reviewed} />}
    </>
  );
}

function Panel({ onClose, reviewed }: { onClose: () => void; reviewed: ReturnType<typeof useReviewed> }) {
  const { notes, add, markSent, remove, edit, archive, setImageLinks } = useNotes();
  const token = useSettings((s) => s.ghToken);
  const ideas = useIdeas((s) => s.ideas);
  const [tab, setTab] = useState<'notes' | 'review'>('notes');
  const [text, setText] = useState('');
  const [tag, setTag] = useState<NoteTag>('idea');
  const [hi, setHi] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const toReview = REVIEWS.filter((r) => !reviewed.map[reviewKey(r)]);
  const reviewedItems = REVIEWS.filter((r) => reviewed.map[reviewKey(r)]);
  const active = notes.filter((n) => !n.archived).sort((a, b) => Number(!!b.priority) - Number(!!a.priority) || b.at - a.at);
  const archived = notes.filter((n) => n.archived);
  const pending = active.filter((n) => !n.sent || needsUpdate(n)).length;

  /** Several picked photos are marked up one after another. */
  const startQueue = (srcs: string[]) => { if (!srcs.length) return; setPick(srcs[0]); setQueue(srcs.slice(1)); };
  const nextInQueue = () => { if (queue.length) { setPick(queue[0]); setQueue((q) => q.slice(1)); } else setPick(null); };
  const fromFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files].slice(0, 6 - images.length);
    Promise.all(list.map((f) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(f); }))).then(startQueue);
  };
  const save = () => {
    if (!text.trim() && !images.length) return;
    add({ id: `n${Date.now()}`, text: text.trim() || 'Screenshot', tag, priority: hi || undefined, images: images.length ? images : undefined, at: Date.now(),
      context: probeContext(ideas) });
    setText(''); setHi(false); setImages([]); setMsg('Saved');
  };
  const send = async () => {
    if (!token) return setMsg('Add a GitHub token in ⚙ first');
    setMsg('Sending…');
    const r = await sendQueued(active, token, markSent, fetch, setImageLinks);
    setMsg(r.failed ? `Sent ${r.sent}. Stopped: check token or connection` : `Sent ${r.sent}`);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(notesAsText(active)); setMsg('Copied'); } catch { setMsg('Copy blocked by the browser'); } };
  const verdict = async (r: ReviewItem, v: Verdict, why = '') => {
    if (!r.issue) { reviewed.set(reviewKey(r), v); return setMsg('Saved'); }
    if (!token) { reviewed.set(reviewKey(r), v); return setMsg('Saved here. Add a token to send it.'); }
    try { setMsg('Sending…'); if (v === 'nailed') await nailIssue(r.issue, token); else await reviseIssue(r.issue, why, token); reviewed.set(reviewKey(r), v); setMsg(v === 'nailed' ? `#${r.issue} closed` : `#${r.issue} sent back`); } catch { setMsg('Could not reach GitHub'); }
  };

  return (
    <div className="body-graphite nt-panel" role="dialog" aria-label="Dev notes">
      <div className="row">
        <div className="gear" role="tablist" aria-label="Dev tools">
          <Pad tone="b" label="Notes" pressed={tab === 'notes'} onPress={() => setTab('notes')}><Icon name="pencil" /></Pad>
          <Pad tone="b" label={`Review (${toReview.length})`} pressed={tab === 'review'} onPress={() => setTab('review')}><Icon name="nail" />{toReview.length > 0 && <small className="nt-n">{toReview.length}</small>}</Pad>
        </div>
        <span className="sp" />
        <Pad label="Close" onPress={onClose}><Icon name="x" /></Pad>
      </div>
      <div className="nt-ctx">{location.hash || '#'} · app notes, not ideas</div>

      {tab === 'notes' && (
        <>
          <div className="row">
            {TAGS.map((t) => <Pad key={t.tag} label={t.label} tone={tag === t.tag ? 'unit' : 'b'} onPress={() => setTag(t.tag)}><Icon name={t.icon} /></Pad>)}
            <span className="sp" />
            <Pad label="High priority" tone={hi ? 'unit' : 'b'} onPress={() => setHi((v) => !v)}><Icon name="flag" /></Pad>
          </div>
          <textarea className="field" aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you notice?" />
          <div className="row">
            <Pad label="Add photos or screenshots" tone="b" onPress={() => fileRef.current?.click()}><Icon name="image" /></Pad>
            <span className="nt-hint"><Icon name="marker" size={16} /> ● ● ●</span>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { fromFiles(e.target.files); e.target.value = ''; }} />
          </div>
          {images.length > 0 && (
            <div className="nt-thumbs">{images.map((src, i) => (
              <span key={i} className="nt-thumb">
                <img src={src} alt={`Image ${i + 1}`} />
                <button aria-label={`Mark up image ${i + 1} again`} className="nt-re" onClick={() => { setImages((a) => a.filter((_, k) => k !== i)); setPick(src); }}><Icon name="marker" size={14} /></button>
                <button aria-label={`Remove image ${i + 1}`} className="nt-x" onClick={() => setImages((a) => a.filter((_, k) => k !== i))}><Icon name="x" size={12} /></button>
              </span>
            ))}</div>
          )}
          <div className="row">
            <Pad label="Save note" tone="unit" onPress={save}><Icon name="check" /></Pad>
            <span className="sp" />
            <Pad label="Send to GitHub" tone="b" onPress={() => void send()}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name="send" size={16} />{pending}</span></Pad>
            <Pad label="Copy all" tone="b" onPress={() => void copy()}><Icon name="copy" size={16} /></Pad>
          </div>
          <div className="nt-msg" aria-live="polite">{msg}</div>
          <div className="nt-list">
            {active.map((n) => <NoteRow key={n.id} n={n} open={openId === n.id} toggle={() => setOpenId(openId === n.id ? null : n.id)} onEdit={edit} onRemove={remove} onArchive={(id) => archive(id, true)} />)}
          </div>
          <button className="nt-folder" aria-expanded={showArchive} onClick={() => setShowArchive((v) => !v)}><Icon name="box" size={16} /> <span>{archived.length}</span></button>
          {showArchive && <div className="nt-list nt-archive">{archived.map((n) => <NoteRow key={n.id} n={n} open={openId === n.id} toggle={() => setOpenId(openId === n.id ? null : n.id)} onEdit={edit} onRemove={remove} onArchive={(id) => archive(id, false)} isArchived />)}</div>}
        </>
      )}

      {tab === 'review' && (
        <div className="nt-list">
          {toReview.map((r) => <ReviewRow key={reviewKey(r)} r={r} open={openId === reviewKey(r)} toggle={() => setOpenId(openId === reviewKey(r) ? null : reviewKey(r))} onSee={() => { location.hash = r.route; onClose(); }} onVerdict={verdict} />)}
          {!toReview.length && <div className="nt-ctx">Nothing waiting.</div>}
          {reviewedItems.map((r) => <div key={reviewKey(r)} className="nt-item"><div className="nt-head" style={{ cursor: 'default' }}><Icon name={reviewed.map[reviewKey(r)] === 'nailed' ? 'nail' : 'pencil'} size={16} /><span className="sum">{r.issue ? `#${r.issue} · ` : ''}{r.title}</span><span /><i className="nt-dot" style={{ background: reviewed.map[reviewKey(r)] === 'nailed' ? '#74c77a' : '#f2ce00' }} /></div></div>)}
          <div className="nt-msg" aria-live="polite">{msg}</div>
        </div>
      )}


      {pick && <Markup src={pick} onCancel={nextInQueue} onDone={(d) => { setImages((a) => [...a, d].slice(0, 6)); nextInQueue(); }} />}
    </div>
  );
}

function ReviewRow({ r, open, toggle, onSee, onVerdict }: { r: ReviewItem; open: boolean; toggle: () => void; onSee: () => void; onVerdict: (r: ReviewItem, v: Verdict, why?: string) => void }) {
  const [revising, setRevising] = useState(false);
  const [why, setWhy] = useState('');
  return (
    <div className="nt-item rv">
      <button className="nt-head" aria-expanded={open} onClick={toggle}><Icon name="nail" size={18} /><span className="sum">{r.issue ? `#${r.issue} · ` : ''}{r.title}</span>{r.round && r.round > 1 ? <small className="nt-round">redo</small> : <span />}<i className="nt-dot" style={{ background: '#76aef0' }} /></button>
      {open && (
        <div className="nt-body">
          <div>{r.summary}</div>
          {revising ? (
            <>
              <textarea className="field" aria-label="What should change" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="What still needs work?" />
              <div className="row"><Pad label="Send back" tone="unit" onPress={() => { onVerdict(r, 'revise', why); setRevising(false); }}><Icon name="send" /></Pad><Pad label="Cancel" tone="b" onPress={() => setRevising(false)}><Icon name="x" /></Pad></div>
            </>
          ) : (
            <div className="row"><Pad label="See it" tone="b" onPress={onSee}><Icon name="eye" /></Pad><span className="sp" /><Pad label="Nailed it" tone="unit" onPress={() => onVerdict(r, 'nailed')}><Icon name="nail" /></Pad><Pad label="More edits" tone="b" onPress={() => setRevising(true)}><Icon name="pencil" /></Pad></div>
          )}
        </div>
      )}
    </div>
  );
}

function NoteRow({ n, open, toggle, onEdit, onRemove, onArchive, isArchived }: { n: Note; open: boolean; toggle: () => void; onEdit: (id: string, p: Partial<Note>) => void; onRemove: (id: string) => void; onArchive: (id: string) => void; isArchived?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(n.text);
  const status = !n.sent ? '#ff6b7c' : needsUpdate(n) ? '#f2ce00' : '#74c77a';
  const pics = n.images ?? n.imageLinks ?? [];
  return (
    <div className={`nt-item ${n.priority ? 'hi' : ''}`}>
      <button className="nt-head" aria-expanded={open} onClick={toggle}><Icon name={tagIcon(n.tag)} size={18} /><span className="sum">{n.text.split('\n')[0]}</span>{pics.length ? <Icon name="image" size={14} /> : n.priority ? <Icon name="flag" size={14} /> : <span />}<i className="nt-dot" style={{ background: status }} title={!n.sent ? 'Not sent' : needsUpdate(n) ? 'Edited since sent' : `Sent #${n.sent.issue}`} /></button>
      {open && (
        <div className="nt-body">
          {editing ? <textarea className="field" aria-label="Edit note" value={draft} onChange={(e) => setDraft(e.target.value)} /> : <div style={{ whiteSpace: 'pre-wrap' }}>{n.text}</div>}
          {pics.length > 0 && <div className="nt-thumbs">{pics.map((src, i) => <a key={i} className="nt-thumb" href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Image ${i + 1}`} /></a>)}</div>}
          <small>{new Date(n.at).toLocaleString()} · {n.context.screen}{n.sent ? ` · #${n.sent.issue}` : ''}</small>
          <div className="row">
            {editing ? <Pad label="Save edit" tone="unit" onPress={() => { onEdit(n.id, { text: draft.trim() || n.text }); setEditing(false); }}><Icon name="check" /></Pad>
              : <Pad label="Edit note" tone="b" onPress={() => { setDraft(n.text); setEditing(true); }}><Icon name="pencil" /></Pad>}
            {TAGS.map((t) => <Pad key={t.tag} label={`Mark as ${t.label}`} tone={n.tag === t.tag ? 'unit' : 'b'} onPress={() => onEdit(n.id, { tag: t.tag })}><Icon name={t.icon} size={16} /></Pad>)}
            <Pad label="High priority" tone={n.priority ? 'unit' : 'b'} onPress={() => onEdit(n.id, { priority: !n.priority })}><Icon name="flag" size={16} /></Pad>
            <span className="sp" />
            <Pad label={isArchived ? 'Restore' : 'Archive'} tone="b" onPress={() => onArchive(n.id)}><Icon name={isArchived ? 'undo' : 'box'} size={16} /></Pad>
            <Pad label="Delete note" tone="b" onPress={() => onRemove(n.id)}><Icon name="trash" size={16} /></Pad>
          </div>
        </div>
      )}
    </div>
  );
}
