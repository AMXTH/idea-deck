import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { App } from '../src/App';
import { useIdeas } from '../src/core/ideas';

class SilentRec { continuous = false; interimResults = false; lang = ''; onresult = null; onend = null; onerror = null; onspeechstart = null; start() {} stop() {} abort() {} }
const realUA = navigator.userAgent;
const setUA = (ua: string) => Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });

beforeEach(() => {
  vi.useFakeTimers();
  location.hash = '#rec';
  useIdeas.setState({ ideas: [], loaded: true });
  (window as any).SpeechRecognition = SilentRec;
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn(() => new Promise(() => {})) }, configurable: true });
});
afterEach(() => { cleanup(); vi.useRealTimers(); setUA(realUA); delete (window as any).SpeechRecognition; });

const pressRec = (getByRole: any) => act(() => { fireEvent.pointerDown(getByRole('button', { name: /^record/i })); });

describe('recorder on the phone', () => {
  it('leaves the mic to speech recognition on Android', async () => {
    setUA('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0 Mobile');
    const { getByRole } = render(<App />);
    await pressRec(getByRole);
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  });

  it('still uses the level meter on desktop', async () => {
    setUA('Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0');
    const { getByRole } = render(<App />);
    await pressRec(getByRole);
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled();
  });

  it('says so when no words have come through after 8 seconds', async () => {
    const { getByRole, findByText } = render(<App />);
    await pressRec(getByRole);
    await act(async () => { vi.advanceTimersByTime(8500); });
    expect(getByRole('status').textContent).toMatch(/not hearing any words/i);
  });
});
