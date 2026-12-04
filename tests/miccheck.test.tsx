import { describe, it, expect, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { MicCheck } from '../src/screens/MicCheck';

afterEach(() => { cleanup(); delete (window as any).SpeechRecognition; });

class EchoRec {
  static last: EchoRec;
  onstart: any; onaudiostart: any; onresult: any; onerror: any; onend: any;
  constructor() { EchoRec.last = this; }
  start() { this.onstart?.(); this.onaudiostart?.(); }
  stop() { this.onend?.(); }
  abort() {}
}

describe('mic check', () => {
  it('says when this browser has no speech recognition', async () => {
    const { getByRole, findByText } = render(<MicCheck />);
    fireEvent.click(getByRole('button', { name: /test microphone/i }));
    expect(await findByText(/no speech recognition/i)).toBeTruthy();
  });

  it('logs what Chrome reports, including words and errors', async () => {
    (window as any).SpeechRecognition = EchoRec;
    const { getByRole, findByText } = render(<MicCheck />);
    fireEvent.click(getByRole('button', { name: /test microphone/i }));
    await findByText(/audiostart/);
    EchoRec.last.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: 'testing one two' }], { isFinal: true })] });
    EchoRec.last.onerror({ error: 'network' });
    const log = await findByText(/error: network/);
    expect(log.textContent).toMatch(/s  start/);
    expect(log.textContent).toMatch(/testing one two/);
  });
});
