'use client';
import {useWebLocale} from './LocaleProvider';

// Animovaný maskot — černá ninja kočka z profilovky bota.
// Mrká, švihá ocasem, cuká ouškem, drží katanu a oči sledují kurzor.

import { useEffect, useId } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';

export const CAT_COLORS = {
  fur: '#15110e',
  furLight: '#2a1c14',
  rim: 'rgba(255, 153, 67, 0.58)',
  earInner: '#a64c21',
  eye: '#ffc16e',
  eyeGlow: '#ffe5a8',
  pupil: '#100b08',
  blade: '#cbd5e1',
  bladeEdge: '#f1f5f9',
  wrap: '#b84f23',
  guard: '#ffad4d',
};
const C = CAT_COLORS;

/** Oči, které jemně sledují kurzor (vypnuto při prefers-reduced-motion). */
export function usePupilFollow(range = 4) {
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 120, damping: 16 });
  const y = useSpring(my, { stiffness: 120, damping: 16 });

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      mx.set(nx * range);
      my.set(ny * range);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reduced, range, mx, my]);

  return { x, y };
}

function Sparkle({ cx, cy, r, delay }: { cx: number; cy: number; r: number; delay: number }) {
  return (
    <motion.path
      d={`M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`}
      fill={C.eyeGlow}
      initial={{ opacity: 0.15, scale: 0.7 }}
      animate={{ opacity: [0.15, 0.9, 0.15], scale: [0.7, 1.15, 0.7] }}
      transition={{ duration: 2.8, delay, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    />
  );
}

/** Celá kočka s katanou — hero maskot. */
export function PogCat({ className }: { className?: string }) {
  const en=useWebLocale()==='en';
  const pupil = usePupilFollow(4.5);

  return (
    <svg viewBox="0 0 360 360" className={className} role="img" aria-label={en?"Pogxyz — ninja cat with a katana":"Pogxyz — ninja kočka s katanou"}>
      <defs>
        <linearGradient id="pc-blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={C.bladeEdge} />
          <stop offset="55%" stopColor={C.blade} />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <radialGradient id="pc-eye" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={C.eyeGlow} />
          <stop offset="100%" stopColor={C.eye} />
        </radialGradient>
        <linearGradient id="pc-badge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffad4d" />
          <stop offset="100%" stopColor="#d85b16" />
        </linearGradient>
      </defs>

      {/* Jiskřičky kolem */}
      <Sparkle cx={52} cy={84} r={7} delay={0.4} />
      <Sparkle cx={318} cy={64} r={5} delay={1.6} />
      <Sparkle cx={330} cy={210} r={6} delay={0.9} />
      <Sparkle cx={30} cy={210} r={4} delay={2.2} />

      {/* Ocas — švihá za tělem */}
      <g className="animate-tail-swish" style={{ transformOrigin: '118px 292px' }}>
        <path
          d="M118 292 C 66 288, 42 250, 62 214 C 70 200, 88 202, 86 220 C 84 240, 96 262, 130 268 Z"
          fill={C.fur}
          stroke={C.rim}
          strokeWidth="2.5"
        />
      </g>

      {/* Katana za tělem (drží ji pravou tlapkou) */}
      <g className="animate-wiggle" style={{ transformOrigin: '262px 250px' }}>
        {/* Čepel */}
        <path d="M258 238 L 334 96 L 342 102 L 276 248 Z" fill="url(#pc-blade)" stroke="#64748b" strokeWidth="1" />
        <path d="M334 96 L 342 102 L 338 88 Z" fill={C.bladeEdge} />
        {/* Záštita */}
        <ellipse cx="264" cy="246" rx="10" ry="7" fill={C.guard} stroke="#a16207" strokeWidth="1.5" transform="rotate(-62 264 246)" />
        {/* Rukojeť s červeným ovinem */}
        <path d="M262 252 L 246 286 L 258 292 L 274 258 Z" fill="#453a5e" stroke="#5d4f80" strokeWidth="1.5" />
        <path d="M259 258 l 12 6 M254 268 l 12 6 M249 278 l 12 6" stroke={C.wrap} strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Tělo — jemně „dýchá" */}
      <g className="anim-breathe" style={{ transformOrigin: '180px 318px' }}>
        <path
          d="M112 296 C 106 240, 130 208, 180 208 C 230 208, 254 240, 248 296 C 246 312, 232 318, 180 318 C 128 318, 114 312, 112 296 Z"
          fill={C.fur}
          stroke={C.rim}
          strokeWidth="2.5"
        />
        {/* Bříško — jemně světlejší */}
        <ellipse cx="180" cy="284" rx="38" ry="30" fill={C.furLight} opacity="0.6" />
      </g>

      {/* Ouška (levé občas cukne) */}
      <g className="animate-ear-twitch" style={{ transformOrigin: '128px 92px' }}>
        <path d="M108 108 L 118 46 L 158 82 Z" fill={C.fur} stroke={C.rim} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M118 96 L 123 62 L 146 82 Z" fill={C.earInner} opacity="0.8" />
      </g>
      <path d="M252 108 L 242 46 L 202 82 Z" fill={C.fur} stroke={C.rim} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M242 96 L 237 62 L 214 82 Z" fill={C.earInner} opacity="0.8" />

      {/* Hlava */}
      <path
        d="M92 138 C 92 96, 128 74, 180 74 C 232 74, 268 96, 268 138 C 268 186, 232 214, 180 214 C 128 214, 92 186, 92 138 Z"
        fill={C.fur}
        stroke={C.rim}
        strokeWidth="2.5"
      />

      {/* Dýňová čepice mezi oušky. */}
      <g>
        <path d="M173 31 C 171 20 178 15 187 17 L 190 31 Z" fill="#627340" stroke="#9ba85b" strokeWidth="2" />
        <path d="M180 30 C 158 23 145 37 147 53 C 149 68 162 75 180 76 C 198 75 211 68 213 53 C 215 37 202 23 180 30 Z" fill="#ed7626" stroke="#ffb65c" strokeWidth="2.5" />
        <path d="M180 31 C 173 42 173 63 180 75 M163 31 C 157 43 158 63 170 72 M197 31 C 203 43 202 63 190 72" fill="none" stroke="#b64d1d" strokeWidth="2.5" />
      </g>

      {/* Oči — mrkají; zorničky sledují kurzor */}
      <g className="animate-cat-blink" style={{ transformOrigin: '180px 140px' }}>
        <ellipse cx="144" cy="140" rx="24" ry="27" fill="url(#pc-eye)" />
        <ellipse cx="216" cy="140" rx="24" ry="27" fill="url(#pc-eye)" />
        <motion.g style={{ x: pupil.x, y: pupil.y }}>
          <ellipse cx="144" cy="141" rx="8.5" ry="17" fill={C.pupil} />
          <ellipse cx="216" cy="141" rx="8.5" ry="17" fill={C.pupil} />
          <circle cx="148" cy="132" r="4" fill="white" opacity="0.9" />
          <circle cx="220" cy="132" r="4" fill="white" opacity="0.9" />
          {/* Druhý, pulsující lesk — oči vypadají živěji */}
          <circle cx="139" cy="150" r="2" fill="white" className="animate-pulse-slow" />
          <circle cx="211" cy="150" r="2" fill="white" className="animate-pulse-slow" />
        </motion.g>
      </g>

      {/* Tvářičky */}
      <ellipse cx="116" cy="170" rx="11" ry="5.5" fill="#db7441" opacity="0.22" />
      <ellipse cx="244" cy="170" rx="11" ry="5.5" fill="#db7441" opacity="0.22" />

      {/* Nosík „×" jako v logu */}
      <g stroke="#b5754e" strokeWidth="3.5" strokeLinecap="round">
        <path d="M174 172 L 186 182" />
        <path d="M186 172 L 174 182" />
      </g>

      {/* Vousky */}
      <g stroke="#d19a6b" strokeWidth="2" strokeLinecap="round" opacity="0.55">
        <path d="M96 150 L 62 144" /><path d="M98 162 L 66 166" />
        <path d="M264 150 L 298 144" /><path d="M262 162 L 294 166" />
      </g>

      {/* Tlapky */}
      <ellipse cx="150" cy="312" rx="17" ry="10" fill={C.fur} stroke={C.rim} strokeWidth="2" />
      <ellipse cx="252" cy="266" rx="14" ry="11" fill={C.fur} stroke={C.rim} strokeWidth="2" />

      {/* POG odznak jako v logu */}
      <g>
        <rect x="130" y="316" width="100" height="36" rx="14" fill="url(#pc-badge)" stroke="#c0a8fc" strokeWidth="2.5" />
        <text
          x="180"
          y="342"
          textAnchor="middle"
          fontFamily="var(--font-display), system-ui, sans-serif"
          fontWeight="800"
          fontSize="24"
          fill="white"
          letterSpacing="2"
        >
          POG
        </text>
      </g>
    </svg>
  );
}

/**
 * Kočka vykukující zpoza hrany — pro CTA sekci.
 * Pozn.: nepoužívá vlastní whileInView (element startuje ořezaný mimo
 * overflow-hidden kontejner, takže by ho IntersectionObserver nikdy neviděl).
 * Místo toho dědí varianty hidden/visible z rodičovské <Reveal> komponenty.
 */
export function PogCatPeek({ className, wave = false }: { className?: string; wave?: boolean }) {
  const en=useWebLocale()==='en';
  const reduced = useReducedMotion();
  const eyeId = useId();
  const pupil = usePupilFollow(3);

  return (
    <motion.svg
      viewBox="0 0 220 130"
      className={className}
      role="img"
      aria-label={en?"Pogxyz cat peeking out":"Vykukující kocour Pogxyz"}
      variants={{
        hidden: { y: '105%' },
        visible: { y: '14%', transition: { type: 'spring', stiffness: 130, damping: 16, delay: 0.3 } },
      }}
    >
      <defs>
        <radialGradient id={eyeId} cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={C.eyeGlow} />
          <stop offset="100%" stopColor={C.eye} />
        </radialGradient>
      </defs>
      {/* Ouška */}
      <path d="M46 60 L 52 14 L 84 40 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M174 60 L 168 14 L 136 40 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M54 52 L 57 26 L 74 40 Z" fill={C.earInner} opacity="0.8" />
      <path d="M166 52 L 163 26 L 146 40 Z" fill={C.earInner} opacity="0.8" />
      {/* Hlava (spodek schovaný za hranou) */}
      <path d="M34 86 C 34 54, 62 38, 110 38 C 158 38, 186 54, 186 86 C 186 112, 170 130, 110 130 C 50 130, 34 112, 34 86 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" />
      {/* Menší dýně, která nepřekryje ouška ani oči. */}
      <g>
        <path d="M106 12 C 105 5 110 2 116 4 L 118 12 Z" fill="#627340" stroke="#9ba85b" strokeWidth="1.5" />
        <path d="M110 12 C 96 8 88 17 89 27 C 90 36 99 40 110 41 C 121 40 130 36 131 27 C 132 17 124 8 110 12 Z" fill="#ed7626" stroke="#ffb65c" strokeWidth="1.7" />
        <path d="M110 12 C 106 19 106 32 110 40 M99 13 C 95 20 96 32 103 38 M121 13 C 125 20 124 32 117 38" fill="none" stroke="#b64d1d" strokeWidth="1.6" />
      </g>
      {/* Oči */}
      <g className="animate-cat-blink" style={{ transformOrigin: '110px 88px' }}>
        <ellipse cx="82" cy="88" rx="17" ry="19" fill={`url(#${eyeId})`} />
        <ellipse cx="138" cy="88" rx="17" ry="19" fill={`url(#${eyeId})`} />
        <motion.g style={{ x: pupil.x, y: pupil.y }}>
          <ellipse cx="82" cy="89" rx="6" ry="12" fill={C.pupil} />
          <ellipse cx="138" cy="89" rx="6" ry="12" fill={C.pupil} />
          <circle cx="85" cy="82" r="2.8" fill="white" opacity="0.9" />
          <circle cx="141" cy="82" r="2.8" fill="white" opacity="0.9" />
        </motion.g>
      </g>
      {/* Nosík × */}
      <g stroke="#b5754e" strokeWidth="2.6" strokeLinecap="round">
        <path d="M105 112 L 115 120" /><path d="M115 112 L 105 120" />
      </g>
      {/* Drápky přes hranu */}
      <ellipse cx="52" cy="128" rx="13" ry="7" fill={C.fur} stroke={C.rim} strokeWidth="2" />
      {wave ? <motion.g animate={reduced ? undefined : {rotate:[0,-22,12,-22,0]}} transition={{duration:1.6,repeat:2,repeatDelay:.6}} style={{transformOrigin:'177px 123px'}}><path d="M162 129 Q155 107 166 91 Q173 81 183 92 L192 110 Q199 125 187 132Z" fill={C.fur} stroke={C.rim} strokeWidth="2"/><ellipse cx="175" cy="108" rx="6" ry="8" fill={C.earInner}/><circle cx="169" cy="97" r="2.5" fill={C.eye}/><circle cx="177" cy="95" r="2.5" fill={C.eye}/><circle cx="184" cy="101" r="2.5" fill={C.eye}/></motion.g> : <ellipse cx="168" cy="128" rx="13" ry="7" fill={C.fur} stroke={C.rim} strokeWidth="2" />}
    </motion.svg>
  );
}
