'use client';
import {useWebLocale} from './LocaleProvider';

// Stavební kočky pro Early Access stránku.
// BuilderCat — buší kladivem do cedule (jiskry, prach, zatloukaný hřebík).
// WrenchPeekCat — druhá kočka vykukuje zpoza hrany s francouzákem,
// mrká a očima sleduje kurzor.

import { motion } from 'motion/react';
import { CAT_COLORS as C, usePupilFollow } from './PogCat';

const WOOD = { light: '#a16207', dark: '#854d0e', post: '#713f12' };

function Spark({ x, y, r, delay = 0 }: { x: number; y: number; r: number; delay?: number }) {
  return (
    <path
      className="anim-spark"
      style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}s` }}
      d={`M ${x} ${y - r} L ${x + r * 0.35} ${y - r * 0.35} L ${x + r} ${y} L ${x + r * 0.35} ${y + r * 0.35} L ${x} ${y + r} L ${x - r * 0.35} ${y + r * 0.35} L ${x - r} ${y} L ${x - r * 0.35} ${y - r * 0.35} Z`}
      fill="#fde047"
    />
  );
}

function Dust({ x, y, r, delay }: { x: number; y: number; r: number; delay: number }) {
  return (
    <circle
      className="anim-dust"
      style={{ animationDelay: `${delay}s` }}
      cx={x}
      cy={y}
      r={r}
      fill="#d08146"
      opacity="0.4"
    />
  );
}

/** Dýňová čepice posazená mezi kočičí ouška. */
function PumpkinHat({ cx, cy, w }: { cx: number; cy: number; w: number }) {
  const half = w / 2;
  const centerY = cy - w * 0.28;
  const radiusY = w * 0.22;
  return (
    <g>
      <path d={`M ${cx - 5} ${centerY - radiusY + 3} C ${cx - 7} ${centerY - radiusY - 9}, ${cx + 1} ${centerY - radiusY - 13}, ${cx + 9} ${centerY - radiusY - 5} L ${cx + 8} ${centerY - radiusY + 4} Z`} fill="#627340" stroke="#9ba85b" strokeWidth="2" />
      <path d={`M ${cx - 4} ${centerY - radiusY + 5} C ${cx - half * .82} ${centerY - radiusY - 1}, ${cx - half} ${centerY - 1}, ${cx - half * .88} ${centerY + radiusY * .55} C ${cx - half * .6} ${centerY + radiusY + 3}, ${cx + half * .6} ${centerY + radiusY + 3}, ${cx + half * .88} ${centerY + radiusY * .55} C ${cx + half} ${centerY - 1}, ${cx + half * .82} ${centerY - radiusY - 1}, ${cx + 4} ${centerY - radiusY + 5} Z`} fill="#ed7626" stroke="#ffb65c" strokeWidth="2.5" />
      <path d={`M ${cx} ${centerY - radiusY + 4} C ${cx - 7} ${centerY - 5}, ${cx - 7} ${centerY + 10}, ${cx} ${centerY + radiusY} M ${cx - 16} ${centerY - radiusY + 8} C ${cx - 23} ${centerY - 3}, ${cx - 19} ${centerY + 10}, ${cx - 10} ${centerY + radiusY - 2} M ${cx + 16} ${centerY - radiusY + 8} C ${cx + 23} ${centerY - 3}, ${cx + 19} ${centerY + 10}, ${cx + 10} ${centerY + radiusY - 2}`} fill="none" stroke="#b64d1d" strokeWidth="2" />
    </g>
  );
}

/** Kočka-stavař: sedí, buší kladivem do cedule EARLY ACCESS. */
export function BuilderCat({ className, sign = ['EARLY', 'ACCESS'] }: { className?: string; sign?: [string, string] }) {
  const en=useWebLocale()==='en';
  return (
    <svg viewBox="0 0 420 330" className={className} role="img" aria-label={en?"Builder cat in a helmet hammering a sign":"Kočka stavař s přilbou zatlouká ceduli"}>
      <defs>
        <radialGradient id="bc-eye" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={C.eyeGlow} />
          <stop offset="100%" stopColor={C.eye} />
        </radialGradient>
        <linearGradient id="bc-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      {/* Poletující prach ze stavby */}
      <Dust x={300} y={200} r={3} delay={0} />
      <Dust x={330} y={230} r={2.2} delay={2.3} />
      <Dust x={280} y={240} r={2.6} delay={4.1} />
      <Dust x={95} y={220} r={2.4} delay={1.2} />

      {/* Cedule na kůlech, do které se zatlouká */}
      <g>
        <rect x="292" y="176" width="10" height="120" rx="3" fill={WOOD.post} />
        <rect x="386" y="176" width="10" height="120" rx="3" fill={WOOD.post} />
        <g transform="rotate(-3 344 160)">
          <rect x="272" y="130" width="144" height="58" rx="8" fill={WOOD.light} stroke={WOOD.dark} strokeWidth="3" />
          <rect x="280" y="138" width="128" height="42" rx="5" fill="none" stroke={WOOD.dark} strokeWidth="1.5" opacity="0.5" />
          <text x="344" y="164" textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight="800" fontSize={sign[0].length > 8 ? 10 : 17} fill="#fef3c7" letterSpacing="1.5">
            {sign[0]}
          </text>
          <text x="344" y="180" textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight="700" fontSize="11" fill="#fde68a" letterSpacing="3">
            {sign[1]}
          </text>
          {/* Zatloukaný hřebík + jiskry v místě úderu */}
          <g className="anim-nail">
            <rect x="284" y="120" width="5" height="16" rx="2" fill="url(#bc-steel)" />
            <rect x="280" y="117" width="13" height="5" rx="2.5" fill="#cbd5e1" />
          </g>
        </g>
      </g>
      <Spark x={276} y={112} r={9} />
      <Spark x={296} y={104} r={6} delay={0.06} />

      {/* Ocas */}
      <g className="animate-tail-swish" style={{ transformOrigin: '96px 268px' }}>
        <path
          d="M96 268 C 52 262, 34 228, 52 196 C 60 182, 76 186, 74 202 C 72 220, 82 240, 110 246 Z"
          fill={C.fur}
          stroke={C.rim}
          strokeWidth="2.5"
        />
      </g>

      {/* Tělo (sedící) */}
      <g className="anim-breathe" style={{ transformOrigin: '160px 296px' }}>
        <path
          d="M100 274 C 96 226, 118 198, 160 198 C 202 198, 224 226, 220 274 C 218 290, 206 296, 160 296 C 114 296, 102 290, 100 274 Z"
          fill={C.fur}
          stroke={C.rim}
          strokeWidth="2.5"
        />
        <ellipse cx="160" cy="264" rx="32" ry="26" fill={C.furLight} opacity="0.6" />
      </g>

      {/* Zadní tlapka */}
      <ellipse cx="130" cy="291" rx="15" ry="9" fill={C.fur} stroke={C.rim} strokeWidth="2" />

      {/* Hlava */}
      <g>
        {/* Ouška (vykukují zpod přilby) */}
        <path d="M76 96 L 84 52 L 116 80 Z" fill={C.fur} stroke={C.rim} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M214 96 L 206 52 L 174 80 Z" fill={C.fur} stroke={C.rim} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M84 88 L 88 62 L 106 78 Z" fill={C.earInner} opacity="0.8" />
        <path d="M206 88 L 202 62 L 184 78 Z" fill={C.earInner} opacity="0.8" />

        <path
          d="M64 128 C 64 94, 94 76, 145 76 C 196 76, 226 94, 226 128 C 226 168, 196 192, 145 192 C 94 192, 64 168, 64 128 Z"
          fill={C.fur}
          stroke={C.rim}
          strokeWidth="2.5"
        />

        {/* Dýně mezi oušky */}
        <PumpkinHat cx={145} cy={84} w={104} />

        {/* Oči — soustředěné na hřebík (zorničky mírně doprava dolů) */}
        <g className="animate-cat-blink" style={{ transformOrigin: '145px 134px' }}>
          <ellipse cx="115" cy="134" rx="19" ry="21" fill="url(#bc-eye)" />
          <ellipse cx="175" cy="134" rx="19" ry="21" fill="url(#bc-eye)" />
          <ellipse cx="121" cy="139" rx="7" ry="13" fill={C.pupil} />
          <ellipse cx="181" cy="139" rx="7" ry="13" fill={C.pupil} />
          <circle cx="124" cy="131" r="3" fill="white" opacity="0.9" />
          <circle cx="184" cy="131" r="3" fill="white" opacity="0.9" />
        </g>

        {/* Tvářičky + nosík × */}
        <ellipse cx="92" cy="158" rx="9" ry="4.5" fill="#db7441" opacity="0.22" />
        <ellipse cx="198" cy="158" rx="9" ry="4.5" fill="#db7441" opacity="0.22" />
        <g stroke="#b5754e" strokeWidth="3" strokeLinecap="round">
          <path d="M140 160 L 150 169" />
          <path d="M150 160 L 140 169" />
        </g>
        {/* Vousky */}
        <g stroke="#d19a6b" strokeWidth="1.8" strokeLinecap="round" opacity="0.55">
          <path d="M68 140 L 40 135" /><path d="M70 152 L 44 156" />
          <path d="M222 140 L 250 135" /><path d="M220 152 L 246 156" />
        </g>
      </g>

      {/* Paže s kladivem — houpe se a buší (pivot v rameni) */}
      <g className="anim-hammer" style={{ transformOrigin: '212px 226px' }}>
        {/* Paže */}
        <path d="M206 218 C 226 208, 246 200, 262 196 L 268 210 C 252 216, 234 226, 220 236 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" />
        {/* Násada */}
        <rect x="258" y="150" width="9" height="58" rx="4" fill={WOOD.light} stroke={WOOD.dark} strokeWidth="1.5" transform="rotate(18 262 179)" />
        {/* Hlava kladiva */}
        <g transform="rotate(18 262 152)">
          <rect x="240" y="138" width="46" height="20" rx="5" fill="url(#bc-steel)" stroke="#64748b" strokeWidth="1.5" />
          <rect x="240" y="138" width="12" height="20" rx="5" fill="#cbd5e1" />
        </g>
        {/* Tlapka na násadě */}
        <ellipse cx="264" cy="200" rx="12" ry="10" fill={C.fur} stroke={C.rim} strokeWidth="2" />
      </g>

      {/* Přední tlapka opřená o zem */}
      <ellipse cx="186" cy="292" rx="14" ry="9" fill={C.fur} stroke={C.rim} strokeWidth="2" />
    </svg>
  );
}

/** Druhá kočka — vykukuje zpoza hrany s francouzákem a přilbou. */
export function WrenchPeekCat({ className }: { className?: string }) {
  const en=useWebLocale()==='en';
  const pupil = usePupilFollow(3);

  return (
    <motion.svg
      viewBox="0 0 260 160"
      className={className}
      role="img"
      aria-label={en?"Cat peeking out with a helmet and wrench":"Vykukující kočka s přilbou a francouzákem"}
      variants={{
        hidden: { y: '105%' },
        visible: { y: '10%', transition: { type: 'spring', stiffness: 120, damping: 15, delay: 0.5 } },
      }}
    >
      <defs>
        <radialGradient id="wc-eye" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={C.eyeGlow} />
          <stop offset="100%" stopColor={C.eye} />
        </radialGradient>
      </defs>

      {/* Francouzák v tlapce — pomalu mává */}
      <g className="animate-wiggle" style={{ transformOrigin: '208px 148px' }}>
        <path d="M204 142 L 216 84 L 228 86 L 218 144 Z" fill="#94a3b8" stroke="#64748b" strokeWidth="1.5" />
        <path d="M210 84 a 12 12 0 1 1 22 4 l -8 -1 -4 8 z" fill="#94a3b8" stroke="#64748b" strokeWidth="1.5" />
        <ellipse cx="210" cy="146" rx="12" ry="9" fill={C.fur} stroke={C.rim} strokeWidth="2" />
      </g>

      {/* Ouška */}
      <path d="M58 84 L 64 42 L 94 66 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M178 84 L 172 42 L 142 66 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M66 76 L 69 52 L 84 65 Z" fill={C.earInner} opacity="0.8" />
      <path d="M170 76 L 167 52 L 152 65 Z" fill={C.earInner} opacity="0.8" />

      {/* Hlava */}
      <path d="M42 108 C 42 78, 68 62, 118 62 C 168 62, 194 78, 194 108 C 194 136, 176 160, 118 160 C 60 160, 42 136, 42 108 Z" fill={C.fur} stroke={C.rim} strokeWidth="2" />

      {/* Dýně lehce nakřivo jako klobouk. */}
      <g transform="rotate(-7 118 68)">
        <PumpkinHat cx={118} cy={70} w={92} />
      </g>

      {/* Oči */}
      <g className="animate-cat-blink" style={{ transformOrigin: '118px 112px' }}>
        <ellipse cx="88" cy="112" rx="16" ry="18" fill="url(#wc-eye)" />
        <ellipse cx="148" cy="112" rx="16" ry="18" fill="url(#wc-eye)" />
        <motion.g style={{ x: pupil.x, y: pupil.y }}>
          <ellipse cx="88" cy="113" rx="5.5" ry="11" fill={C.pupil} />
          <ellipse cx="148" cy="113" rx="5.5" ry="11" fill={C.pupil} />
          <circle cx="91" cy="106" r="2.6" fill="white" opacity="0.9" />
          <circle cx="151" cy="106" r="2.6" fill="white" opacity="0.9" />
        </motion.g>
      </g>

      {/* Nosík × + tvářičky */}
      <ellipse cx="66" cy="132" rx="8" ry="4" fill="#db7441" opacity="0.22" />
      <ellipse cx="170" cy="132" rx="8" ry="4" fill="#db7441" opacity="0.22" />
      <g stroke="#b5754e" strokeWidth="2.6" strokeLinecap="round">
        <path d="M113 134 L 123 142" /><path d="M123 134 L 113 142" />
      </g>

      {/* Tlapka přes hranu */}
      <ellipse cx="66" cy="158" rx="13" ry="7" fill={C.fur} stroke={C.rim} strokeWidth="2" />
    </motion.svg>
  );
}
