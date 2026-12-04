import { useState } from 'react';
import { Pad, Icon, Slide } from '../hw';
import { applyTable, useSettings } from '../core/settings';
import { go } from '../core/route';
import { MicCheck, BUILD } from './MicCheck';

function Secret({ label, value, onSave, placeholder }: { label: string; value: string; onSave(v: string): void; placeholder: string }) {
  const [v, setV] = useState(value);
  const [show, setShow] = useState(false);
  return (
    <label className="fld">
      <span>{label}</span>
      <span className="fld-row">
        <input type={show ? 'text' : 'password'} value={v} placeholder={placeholder} autoComplete="off" spellCheck={false}
          onChange={(e) => setV(e.target.value)} onBlur={() => onSave(v.trim())} />
        <button type="button" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
      </span>
      <small>{value ? '● saved on this phone' : '○ not set'}</small>
    </label>
  );
}

/** Table finish, keys, and the way into the archive. */
export function Settings() {
  const s = useSettings();
  const pick = (t: 'charcoal' | 'milk') => { s.set({ table: t }); applyTable(t); };
  return (
    <div className="screen settings">
      <div className="bar">
        <Pad label="Back" onPress={() => history.length > 1 ? history.back() : go('#deck')}><Icon name="back" /></Pad>
        <div className="title">Settings</div>
        <span style={{ width: 44 }} />
      </div>
      <section className="set body-graphite">
        <h4>Table</h4>
        <div className="swatches" role="radiogroup" aria-label="Table finish">
          <button type="button" role="radio" aria-checked={s.table === 'charcoal'} className={`sw charcoal ${s.table === 'charcoal' ? 'on' : ''}`} onClick={() => pick('charcoal')}><i />Charcoal</button>
          <button type="button" role="radio" aria-checked={s.table === 'milk'} className={`sw milk ${s.table === 'milk' ? 'on' : ''}`} onClick={() => pick('milk')}><i />Milky white</button>
        </div>
        <div className="set-row"><span>Haptics</span><Slide on={s.haptics} onToggle={(v) => s.set({ haptics: v })} label="Haptics" /></div>
      </section>
      <section className="set body-graphite">
        <h4>Microphone</h4>
        <p>If REC hears nothing, run this and send Claude a screenshot of the list.</p>
        <MicCheck />
      </section>
      <section className="set body-graphite">
        <h4>Archive</h4>
        <p>Sent ideas live in <b>{s.ideasRepo}</b>. Open one to review it or bring it back to the recorder.</p>
        <button type="button" className="newbtn sm" onClick={() => go('#archive')}><Icon name="box" size={18} />Open archive</button>
      </section>
      <section className="set body-graphite">
        <h4>GitHub</h4>
        <Secret label="Token" value={s.ghToken} placeholder="github_pat_…" onSave={(v) => s.set({ ghToken: v })} />
        <label className="fld"><span>Ideas repo</span>
          <input defaultValue={s.ideasRepo} spellCheck={false} onBlur={(e) => s.set({ ideasRepo: e.target.value.trim() || 'AMXTH/ideas' })} /></label>
        <p className="help">Make a <b>fine-grained token</b> (GitHub → Settings → Developer settings → Fine-grained tokens) for <b>AMXTH/ideas</b> and <b>AMXTH/idea-deck</b>.
          Permissions: <b>Contents: read and write</b> on both, and <b>Issues: read and write</b> on idea-deck (for dev notes).</p>
      </section>
      <section className="set body-graphite">
        <h4>Claude</h4>
        <Secret label="API key" value={s.claudeKey} placeholder="sk-ant-…" onSave={(v) => s.set({ claudeKey: v })} />
        <p className="help">Used only to tidy your words into the summary (a small, cheap model). It's stored on this phone and sent only to Anthropic. Get one at console.anthropic.com.</p>
      </section>
      <p className="build">Build {BUILD}</p>
    </div>
  );
}
