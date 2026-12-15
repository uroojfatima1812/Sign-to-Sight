import { useMemo } from 'react';

// Signature motif: sound waves that shift from cyan (sound) to amber (sight).
export default function Waveform({ active = false, bars = 40, height = 64 }) {
  const items = useMemo(
    () => Array.from({ length: bars }, (_, i) => {
      const env = Math.sin((i / (bars - 1)) * Math.PI); // taller in the middle
      const h = 0.18 + 0.82 * env * (0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898)));
      return { i, h: h.toFixed(2), p: (i / (bars - 1)).toFixed(2) };
    }),
    [bars]
  );
  return (
    <div className={`wave ${active ? 'on' : ''}`} style={{ '--wh': `${height}px` }} aria-hidden="true">
      {items.map((b) => <i key={b.i} style={{ '--h': b.h, '--p': b.p, '--n': b.i }} />)}
    </div>
  );
}
