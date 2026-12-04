/** Procedural wear: seeded scratches, chips and worn corners. Same seed, same marks. */
export function wearSvg(seed: number, w: number, h: number): string {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = (n: number) => n.toFixed(1);
  let p = '';
  const lines = Math.round((w * h) / 4600);
  for (let i = 0; i < lines; i++) {
    const x = r() * w, y = r() * h, a = (r() - 0.5) * 1.1 + (r() < 0.5 ? 0 : 1.6), L = 6 + r() ** 2 * 60;
    p += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * L)}" y2="${f(y + Math.sin(a) * L)}" stroke="${r() < 0.7 ? '#fff' : '#000'}" stroke-opacity="${(0.05 + r() * 0.12).toFixed(2)}" stroke-width="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  for (let i = 0; i < lines * 1.5; i++) p += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${(0.3 + r() * 0.9).toFixed(2)}" fill="#fff" fill-opacity="${(0.04 + r() * 0.1).toFixed(2)}"/>`;
  const g = `<radialGradient id="cw${seed}"><stop offset="0" stop-color="#d8d2c4" stop-opacity=".22"/><stop offset="1" stop-color="#d8d2c4" stop-opacity="0"/></radialGradient>`;
  const c = (x: number, y: number, rr: number) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="url(#cw${seed})"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs>${g}</defs>${p}${c(8, 8, 34)}${c(w - 8, h - 8, 44)}${c(w - 8, 10, 22)}${c(6, h - 10, 26)}</svg>`;
}

export function Wear({ seed, w = 328, h = 640 }: { seed: number; w?: number; h?: number }) {
  return <div className="wear" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wearSvg(seed, w, h) }} />;
}
