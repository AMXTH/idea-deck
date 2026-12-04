/** Old-fashioned white-on-black roller counter. */
export function Counter({ value, digits = 3, small, label }: { value: number; digits?: number; small?: boolean; label?: string }) {
  const max = 10 ** digits - 1;
  const s = String(Math.max(0, Math.min(max, Math.floor(value)))).padStart(digits, '0');
  return (
    <span className={`counter ${small ? 'sm' : ''}`} role="img" aria-label={label ?? `${Number(s)} minutes`}>
      {[...s].map((d, i) => <span key={i} className="drum">{d}</span>)}
    </span>
  );
}
