import type { CSSProperties } from 'react';

export function ChristmasAtmosphere() {
  return (
    <div className="winter-atmosphere" aria-hidden="true">
      <div className="winter-lights" />
      {Array.from({ length: 24 }, (_, i) => (
        <span key={i} className="winter-flake" style={{
          left: `${(i * 37 + 3) % 100}%`,
          fontSize: `${9 + (i * 7) % 11}px`,
          animationDelay: `${(i * 11 % 27) / 10}s`,
          '--drift': `${(i % 2 ? -1 : 1) * (22 + i % 5 * 9)}px`,
        } as CSSProperties}>{i % 3 === 0 ? '❄' : i % 3 === 1 ? '•' : '❅'}</span>
      ))}
    </div>
  );
}
