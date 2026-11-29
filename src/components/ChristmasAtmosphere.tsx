import type { CSSProperties } from 'react';

const branches = [
  'M0 0V-10M0-4l-3-3m3 3 3-3M0-7l-2-2m2 2 2-2',
  'M0 0V-10M0-5l-4-2m4 2 4-2M0-7l-2-3m2 3 2-3',
  'M0 0l-2-3 2-3 2 3Zm0-6v-5m0 3-2-2m2 2 2-2',
];

export function ChristmasAtmosphere() {
  return (
    <div className="winter-atmosphere" aria-hidden="true">
      <svg width="0" height="0" className="winter-flake-defs" focusable="false">
        <defs>{branches.map((branch, i) => (
          <symbol key={branch} id={`winter-crystal-${i}`} viewBox="-12 -12 24 24">
            <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              {[0, 60, 120, 180, 240, 300].map(angle => <path key={angle} d={branch} transform={`rotate(${angle})`}/>)}
            </g>
          </symbol>
        ))}</defs>
      </svg>
      <div className="winter-lights" />
      {Array.from({length: 30}, (_, i) => (
        <span key={i} className="winter-flake" style={{
          left: `${(i * 37 + 1) % 100}%`,
          width: `${10 + i * 7 % 16}px`,
          animationDelay: `${(i * 13 % 45) / 10}s`,
          '--sway': `${(i % 2 ? -1 : 1) * (15 + i % 6 * 5)}px`,
          '--sway-time': `${3 + i % 4}s`,
          '--phase': `-${i % 6}s`,
        } as CSSProperties}>
          <svg viewBox="-12 -12 24 24" focusable="false"><use href={`#winter-crystal-${i % branches.length}`} width="24" height="24" x="-12" y="-12"/></svg>
        </span>
      ))}
    </div>
  );
}
