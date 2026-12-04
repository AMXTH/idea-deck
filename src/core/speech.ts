/** Chrome's speech recognition, kept running until stop(): Chrome ends a session after a pause, so we restart it. */
type Handlers = { onFinal(text: string): void; onInterim(text: string): void; onActivity(): void; onError(reason: string, fatal: boolean): void };
type RecCtor = new () => any;

const FATAL = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported']);

export function speechCtor(): RecCtor | undefined {
  const w = globalThis as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function startRecognizer(h: Handlers, Impl: RecCtor | undefined = speechCtor()): { ok: true; stop(): void } | { ok: false; reason: 'unsupported' } {
  if (!Impl) return { ok: false, reason: 'unsupported' };
  const rec = new Impl();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = 'en-US';
  let running = true;
  let done = 0; // results already emitted as final in this session
  rec.onspeechstart = () => h.onActivity();
  rec.onresult = (e: any) => {
    h.onActivity();
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      const text = String(r[0]?.transcript ?? '').trim();
      if (r.isFinal) { if (i >= done) { done = i + 1; if (text) h.onFinal(text); } }
      else interim += (interim ? ' ' : '') + text;
    }
    h.onInterim(interim);
  };
  rec.onerror = (e: any) => {
    const reason = String(e?.error ?? 'error');
    if (reason === 'no-speech' || reason === 'aborted') return; // silence or our own stop: just restart
    const fatal = FATAL.has(reason);
    if (fatal) running = false;
    h.onError(reason, fatal);
  };
  rec.onend = () => {
    if (!running) return;
    done = 0;
    try { rec.start(); } catch { /* already starting */ }
  };
  try { rec.start(); } catch { /* ignore */ }
  return { ok: true, stop() { running = false; try { rec.stop(); } catch { /* ignore */ } h.onInterim(''); } };
}
