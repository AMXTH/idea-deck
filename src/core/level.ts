import { createVad } from './vad';
/** Live microphone level (0..1) for the meter. Returns null if the mic can't be opened alongside speech recognition. */
export async function startLevel(onLevel: (v: number) => void, onVoice?: (on: boolean) => void): Promise<{ stop(): void } | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const Ctx = (window.AudioContext ?? (window as any).webkitAudioContext) as typeof AudioContext;
    const ctx = new Ctx();
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const spec = new Float32Array(an.frequencyBinCount);
    const hz = ctx.sampleRate / an.fftSize, lo = Math.floor(250 / hz), hi = Math.ceil(3500 / hz);
    const vad = createVad();
    let level = 0, raf = 0;
    const loop = () => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const target = Math.min(1, Math.max(0, (20 * Math.log10(rms + 1e-6) + 55) / 45)); // -55 dB → 0, -10 dB → 1
      level = target > level ? target : level * 0.86 + target * 0.14; // fast attack, slow release
      onLevel(level);
      if (onVoice) {
        an.getFloatFrequencyData(spec); // dB per bin, speech band only
        let pow = 0, logSum = 0;
        for (let i = lo; i <= hi; i++) { const p = Math.pow(10, spec[i] / 10) + 1e-12; pow += p; logSum += Math.log(p); }
        const n = hi - lo + 1, mean = pow / n;
        onVoice(vad.frame(10 * Math.log10(mean), Math.exp(logSum / n) / mean, performance.now()));
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return { stop() { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); onLevel(0); } };
  } catch {
    return null;
  }
}
