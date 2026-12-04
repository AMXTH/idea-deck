import { useEffect, useRef, useState } from 'react';
import { speechCtor } from '../core/speech';

declare const __BUILD__: string;
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

const EVENTS = ['start', 'audiostart', 'soundstart', 'speechstart', 'speechend', 'soundend', 'audioend', 'nomatch', 'end'] as const;

/** A bare speech-recognition run that logs every event Chrome sends, so a silent failure has a name. */
export function MicCheck() {
  const [log, setLog] = useState<string[]>([]);
  const [on, setOn] = useState(false);
  const rec = useRef<any>(null);
  const t0 = useRef(0);
  const add = (s: string) => setLog((l) => [...l.slice(-40), `${((performance.now() - t0.current) / 1000).toFixed(1)}s  ${s}`]);

  const stopIt = () => { try { rec.current?.stop(); } catch { /* */ } rec.current = null; setOn(false); };
  useEffect(() => () => { try { rec.current?.abort(); } catch { /* */ } }, []);

  const run = async () => {
    if (on) { stopIt(); return; }
    t0.current = performance.now();
    setLog([]);
    const lines: string[] = [];
    lines.push(`build ${BUILD}`, `standalone app: ${matchMedia?.('(display-mode: standalone)').matches ? 'yes' : 'no'}`);
    try { const p = await (navigator as any).permissions?.query({ name: 'microphone' }); if (p) lines.push(`mic permission: ${p.state}`); } catch { /* not supported */ }
    lines.forEach(add);
    const Ctor = speechCtor();
    if (!Ctor) { add('✗ no speech recognition in this browser'); return; }
    const r = new Ctor();
    r.continuous = true; r.interimResults = true; r.lang = 'en-US';
    for (const ev of EVENTS) r[`on${ev}`] = () => { add(ev); if (ev === 'end') { rec.current = null; setOn(false); } };
    r.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) add(`${e.results[i].isFinal ? 'words' : 'hearing'}: “${e.results[i][0]?.transcript ?? ''}”`); };
    r.onerror = (e: any) => add(`✗ error: ${e?.error ?? 'unknown'}${e?.message ? ` (${e.message})` : ''}`);
    rec.current = r;
    try { r.start(); setOn(true); add('asked Chrome to listen — say something'); } catch (e) { add(`✗ start failed: ${String((e as Error)?.message ?? e)}`); }
  };

  return (
    <div className="miccheck">
      <button type="button" className="newbtn sm" onClick={() => void run()}>{on ? 'Stop test' : 'Test microphone'}</button>
      {log.length > 0 && <pre aria-live="polite">{log.join('\n')}</pre>}
    </div>
  );
}
