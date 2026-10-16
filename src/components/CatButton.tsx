'use client';

// Originální CTA tlačítko s maskotem: při najetí vykoukne kočka Pog zpoza
// horní hrany (oči sledují kurzor, mrká), z levého boku vyšvihne ocásek.
// Při stisknutí se kočka lekne a schová. Respektuje prefers-reduced-motion.

import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRING } from '@/lib/motion';
import { CAT_COLORS as C, usePupilFollow } from './PogCat';

const VARIANT_CLASS = {
  primary: 'btn-primary',
  accent: 'btn-accent',
  ghost: 'btn-ghost',
} as const;

function PeekHead({ shown }: { shown: boolean }) {
  const pupil = usePupilFollow(2.5);
  return (
    <svg viewBox="0 0 120 78" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="cb-eye" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={C.eyeGlow} />
          <stop offset="100%" stopColor={C.eye} />
        </radialGradient>
      </defs>
      {/* Ouška */}
      <path d="M24 40 L 28 8 L 52 26 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M96 40 L 92 8 L 68 26 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M30 34 L 33 16 L 45 26 Z" fill={C.earInner} opacity="0.8" />
      <path d="M90 34 L 87 16 L 75 26 Z" fill={C.earInner} opacity="0.8" />
      {/* Vršek hlavy (spodek zůstává schovaný za tlačítkem) */}
      <path d="M14 62 C 14 38, 34 24, 60 24 C 86 24, 106 38, 106 62 C 106 74, 96 78, 60 78 C 24 78, 14 74, 14 62 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" />
      {/* Oči — sledují kurzor, mrkají */}
      <g className="animate-cat-blink" style={{ transformOrigin: '60px 56px' }}>
        <ellipse cx="42" cy="56" rx="11" ry="12.5" fill="url(#cb-eye)" />
        <ellipse cx="78" cy="56" rx="11" ry="12.5" fill="url(#cb-eye)" />
        <motion.g style={{ x: pupil.x, y: pupil.y }}>
          <ellipse cx="42" cy="57" rx="4" ry="8" fill={C.pupil} />
          <ellipse cx="78" cy="57" rx="4" ry="8" fill={C.pupil} />
          <circle cx="44.5" cy="52" r="2" fill="white" opacity="0.9" />
          <circle cx="80.5" cy="52" r="2" fill="white" opacity="0.9" />
        </motion.g>
      </g>
      {/* Nadšené obočí, když kočka kouká */}
      {shown && (
        <g stroke={C.rim} strokeWidth="2" strokeLinecap="round" opacity="0.7">
          <path d="M33 38 Q 42 34 51 38" fill="none" />
          <path d="M69 38 Q 78 34 87 38" fill="none" />
        </g>
      )}
      {/* Drápky přes hranu */}
      <ellipse cx="30" cy="77" rx="8" ry="4" fill={C.fur} stroke={C.rim} strokeWidth="1.6" />
      <ellipse cx="90" cy="77" rx="8" ry="4" fill={C.fur} stroke={C.rim} strokeWidth="1.6" />
    </svg>
  );
}

export function CatButton({
  href,
  children,
  variant = 'primary',
  external,
  className = '',
  catSide = 'right',
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof VARIANT_CLASS;
  external?: boolean;
  className?: string;
  /** Ze které strany tlačítka kočka vykukuje. */
  catSide?: 'right' | 'left';
}) {
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  const reduced = useReducedMotion();
  const shown = hover && !down;
  const t = reduced ? { duration: 0 } : SPRING.bouncy;

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setDown(false);
      }}
    >
      {/* Kočka schovaná ZA tlačítkem — vykoukne nad horní hranu */}
      <motion.span
        aria-hidden
        className={`pointer-events-none absolute top-[-30px] z-0 h-[48px] w-[74px] ${catSide === 'right' ? 'right-4' : 'left-4'}`}
        initial={false}
        animate={{ y: shown ? 0 : 42, rotate: shown ? (catSide === 'right' ? -3 : 3) : 0, opacity: shown ? 1 : 0 }}
        transition={t}
      >
        <PeekHead shown={shown} />
      </motion.span>

      {/* Ocásek vyšvihne z boku */}
      <motion.span
        aria-hidden
        className={`pointer-events-none absolute bottom-1.5 z-0 h-[26px] w-[30px] ${catSide === 'right' ? 'left-[-20px]' : 'right-[-20px] -scale-x-100'}`}
        initial={false}
        animate={{ x: shown ? 0 : 26, rotate: shown ? -10 : 0, opacity: shown ? 1 : 0 }}
        transition={t}
        style={{ transformOrigin: 'bottom right' }}
      >
        <svg viewBox="0 0 60 52" className="h-full w-full">
          <path d="M58 44 C 30 46, 12 34, 16 14 C 18 5, 30 6, 29 16 C 28 27, 38 36, 60 36 Z" fill={C.fur} stroke={C.rim} strokeWidth="2.5" />
        </svg>
      </motion.span>

      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className={`${VARIANT_CLASS[variant]} relative z-10 w-full`}
        onMouseDown={() => setDown(true)}
        onMouseUp={() => setDown(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        {children}
      </a>
    </span>
  );
}
