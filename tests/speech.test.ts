import { describe, it, expect, vi } from 'vitest';
import { startRecognizer } from '../src/core/speech';

class FakeRec {
  static last: FakeRec;
  continuous = false; interimResults = false; lang = '';
  onresult: ((e: any) => void) | null = null; onend: (() => void) | null = null; onerror: ((e: any) => void) | null = null; onspeechstart: (() => void) | null = null;
  starts = 0; stopped = 0;
  constructor() { FakeRec.last = this; }
  start() { this.starts++; }
  stop() { this.stopped++; }
  abort() { this.stopped++; }
  emit(results: { t: string; final: boolean }[], resultIndex = 0) {
    const list = results.map((r) => Object.assign([{ transcript: r.t }], { isFinal: r.final }));
    this.onresult?.({ resultIndex, results: list });
  }
}

describe('speech recognizer', () => {
  it('reports unsupported browsers', () => {
    expect(startRecognizer({ onFinal() {}, onInterim() {}, onActivity() {}, onError() {} }, undefined)).toEqual({ ok: false, reason: 'unsupported' });
  });
  it('emits each final result once', () => {
    const fin = vi.fn(); const int = vi.fn();
    const r = startRecognizer({ onFinal: fin, onInterim: int, onActivity() {}, onError() {} }, FakeRec as any);
    expect(r.ok).toBe(true);
    const rec = FakeRec.last;
    expect(rec.continuous && rec.interimResults).toBe(true);
    rec.emit([{ t: 'hello', final: false }]);
    rec.emit([{ t: 'hello there', final: true }]);
    rec.emit([{ t: 'hello there', final: true }, { t: 'more', final: false }], 1);
    expect(fin).toHaveBeenCalledTimes(1);
    expect(fin).toHaveBeenCalledWith('hello there');
    expect(int).toHaveBeenLastCalledWith('more');
  });
  it('restarts after Chrome ends a session, until stopped', () => {
    const fin = vi.fn();
    const r = startRecognizer({ onFinal: fin, onInterim() {}, onActivity() {}, onError() {} }, FakeRec as any);
    const rec = FakeRec.last;
    rec.onend?.();
    expect(rec.starts).toBe(2);
    rec.emit([{ t: 'new session words', final: true }]);
    expect(fin).toHaveBeenCalledWith('new session words');
    if (r.ok) r.stop();
    rec.onend?.();
    expect(rec.starts).toBe(2);
  });
  it('stops on a permission error and reports it', () => {
    const err = vi.fn();
    startRecognizer({ onFinal() {}, onInterim() {}, onActivity() {}, onError: err }, FakeRec as any);
    const rec = FakeRec.last;
    rec.onerror?.({ error: 'not-allowed' });
    rec.onend?.();
    expect(err).toHaveBeenCalledWith('not-allowed', true);
    expect(rec.starts).toBe(1);
  });

  it('reports a recoverable error without stopping, and keeps quiet about silence', () => {
    const err = vi.fn();
    startRecognizer({ onFinal() {}, onInterim() {}, onActivity() {}, onError: err }, FakeRec as any);
    const rec = FakeRec.last;
    rec.onerror?.({ error: 'no-speech' });
    rec.onend?.();
    expect(err).not.toHaveBeenCalled();
    rec.onerror?.({ error: 'network' });
    rec.onend?.();
    expect(err).toHaveBeenCalledWith('network', false);
    expect(rec.starts).toBe(3);
  });
});
