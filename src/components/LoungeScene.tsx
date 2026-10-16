'use client';
import {useWebLocale} from './LocaleProvider';
// Útulná lounge scéna — kočka Pog a parta stylizovaných kamarádů z cirkusu
// posedávají na gaučích, na stolku hraje rádio, v rohu svítí lampa.
// Postavy jsou volné, zjednodušené „chibi" interpretace (fan-art styl).

const notes = [
  { x: 505, y: 300, d: 0, s: 1 },
  { x: 530, y: 310, d: 1.4, s: 0.8 },
  { x: 485, y: 305, d: 2.6, s: 0.9 },
  { x: 548, y: 298, d: 3.6, s: 0.7 },
];

export function LoungeScene({ className }: { className?: string }) {
  const en=useWebLocale()==='en';
  return (
    <svg viewBox="0 0 1000 490" className={className} role="img" aria-label={en?"Pogxyz lounge — the cat and friends relaxing by the radio":"Pogxyz lounge — kocour a kamarádi z cirkusu odpočívají u rádia"}>
      <defs>
        <linearGradient id="lg-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a1030" />
          <stop offset="100%" stopColor="#120b22" />
        </linearGradient>
        <linearGradient id="lg-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f0a1c" />
          <stop offset="100%" stopColor="#0a0712" />
        </linearGradient>
        <radialGradient id="lg-lamp" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="rgba(250,204,21,0.35)" />
          <stop offset="100%" stopColor="rgba(250,204,21,0)" />
        </radialGradient>
        <linearGradient id="lg-couch" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a2f8f" />
          <stop offset="100%" stopColor="#38236e" />
        </linearGradient>
        <radialGradient id="lg-rug" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(139,92,246,0.28)" />
          <stop offset="100%" stopColor="rgba(139,92,246,0.05)" />
        </radialGradient>
      </defs>

      {/* Pozadí */}
      <rect x="0" y="0" width="1000" height="330" fill="url(#lg-wall)" />
      <rect x="0" y="330" width="1000" height="160" fill="url(#lg-floor)" />

      {/* Okno s noční oblohou */}
      <g>
        <rect x="70" y="45" width="180" height="150" rx="10" fill="#0b1226" stroke="#2a2350" strokeWidth="4" />
        <line x1="160" y1="45" x2="160" y2="195" stroke="#2a2350" strokeWidth="3" />
        <line x1="70" y1="120" x2="250" y2="120" stroke="#2a2350" strokeWidth="3" />
        <circle cx="215" cy="80" r="16" fill="#f5f0d0" opacity="0.9" />
        <circle cx="208" cy="75" r="16" fill="#0b1226" />
        {[[100, 70], [130, 100], [110, 150], [200, 150], [95, 110]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="1.6" fill="#fff" className="star" style={{ animationDelay: `${i * 0.7}s` }} />
        ))}
      </g>

      {/* Rámované logo / plakát na zdi */}
      <g transform="translate(760, 60)">
        <rect x="0" y="0" width="150" height="120" rx="10" fill="#1c1330" stroke="#3a2d63" strokeWidth="4" />
        <text x="75" y="70" textAnchor="middle" fontFamily="var(--font-display), sans-serif" fontWeight="800" fontSize="34" fill="#8b5cf6">POG</text>
        <text x="75" y="96" textAnchor="middle" fontFamily="var(--font-inter), sans-serif" fontSize="11" letterSpacing="3" fill="#6b5a9a">LOUNGE</text>
      </g>

      {/* Stojací lampa + její záře */}
      <ellipse cx="930" cy="250" rx="130" ry="150" fill="url(#lg-lamp)" className="anim-lamp" />
      <g>
        <rect x="924" y="240" width="12" height="150" fill="#2a2350" />
        <path d="M900 240 L960 240 L948 205 L912 205 Z" fill="#facc15" opacity="0.85" />
        <ellipse cx="930" cy="392" rx="34" ry="8" fill="#2a2350" />
      </g>

      {/* Koberec */}
      <ellipse cx="500" cy="405" rx="420" ry="70" fill="url(#lg-rug)" />

      {/* ===== NÁBYTEK + POSTAVY ===== */}

      {/* Levý gauč */}
      <Couch x={70} y={300} w={320} />
      {/* Pravý gauč */}
      <Couch x={610} y={300} w={320} />
      {/* Křeslo uprostřed vlevo */}
      <Armchair x={360} y={320} />

      {/* Stolek s rádiem uprostřed */}
      <g transform="translate(455, 355)">
        <rect x="0" y="40" width="90" height="12" rx="4" fill="#2a1c4a" />
        <rect x="8" y="52" width="8" height="40" fill="#241640" />
        <rect x="74" y="52" width="8" height="40" fill="#241640" />
        <Radio x={12} y={4} />
        {/* Plovoucí noty */}
        {notes.map((n, i) => (
          <g key={i} className="anim-note" style={{ animationDelay: `${n.d}s`, transformOrigin: `${n.x - 455}px ${n.y - 355}px` }}>
            <g transform={`translate(${n.x - 455 - 6},${n.y - 355 - 6}) scale(${n.s})`} fill="#c0a8fc">
              <circle cx="2" cy="12" r="3.4" />
              <rect x="4.6" y="2" width="1.8" height="10" />
              <path d="M4.6 2 q6 1 5 6 q-2 -4 -5 -3 Z" />
            </g>
          </g>
        ))}
      </g>

      {/* Polštáře pro útulnost */}
      <Pillow x={330} y={302} c="#f43f5e" />
      <Pillow x={640} y={304} c="#facc15" />
      <Pillow x={862} y={302} c="#e879f9" />

      {/* Kočka Pog relaxuje na gauči s hrnkem čaje */}
      <g transform="translate(150, 236)"><g className="anim-bob" style={{ animationDelay: '0.4s' }}><LoungeCat /></g></g>

      {/* Rostlina v rohu */}
      <g transform="translate(40, 300)">
        <path d="M20 90 L14 40 L26 40 Z" fill="#241640" />
        <path d="M20 46 q-24 -34 -6 -46 q4 20 12 22 q-10 -22 8 -28 q-2 22 6 26 q2 -20 16 -18 q-14 12 -10 30 Z" fill="#5a3fa0" />
      </g>
    </svg>
  );
}

/* ---------- Nábytek ---------- */
function Couch({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x="0" y="30" width={w} height="70" rx="18" fill="url(#lg-couch)" />
      <rect x="-6" y="-6" width="46" height="100" rx="18" fill="url(#lg-couch)" />
      <rect x={w - 40} y="-6" width="46" height="100" rx="18" fill="url(#lg-couch)" />
      <rect x="18" y="4" width={w - 36} height="46" rx="14" fill="#553aa0" />
      <rect x="30" y="42" width={w - 60} height="34" rx="12" fill="#5f43b0" opacity="0.7" />
      <ellipse cx={w / 2} cy="112" rx={w / 2} ry="12" fill="#000" opacity="0.25" />
    </g>
  );
}
function Armchair({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x="0" y="14" width="120" height="66" rx="16" fill="url(#lg-couch)" />
      <rect x="-6" y="-8" width="34" height="90" rx="14" fill="url(#lg-couch)" />
      <rect x="92" y="-8" width="34" height="90" rx="14" fill="url(#lg-couch)" />
      <rect x="24" y="0" width="72" height="40" rx="12" fill="#553aa0" />
      <ellipse cx="60" cy="92" rx="64" ry="10" fill="#000" opacity="0.25" />
    </g>
  );
}
function Radio({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x="0" y="0" width="66" height="40" rx="7" fill="#7a3aed" stroke="#a37af9" strokeWidth="2" />
      <rect x="6" y="7" width="26" height="26" rx="4" fill="#120b22" />
      <circle cx="19" cy="20" r="8" fill="#facc15" opacity="0.9" />
      <circle cx="19" cy="20" r="3" fill="#120b22" />
      <circle cx="44" cy="13" r="4" fill="#facc15" />
      <circle cx="56" cy="13" r="4" fill="#fb7185" />
      {/* mini equalizer */}
      <g fill="#c0a8fc">
        <rect x="40" y="26" width="3" height="8" className="animate-pulse-slow" />
        <rect x="46" y="22" width="3" height="12" className="animate-pulse-slow" style={{ animationDelay: '0.3s' }} />
        <rect x="52" y="28" width="3" height="6" className="animate-pulse-slow" style={{ animationDelay: '0.6s' }} />
        <rect x="58" y="24" width="3" height="10" className="animate-pulse-slow" style={{ animationDelay: '0.9s' }} />
      </g>
      <rect x="20" y="-8" width="2" height="10" fill="#a37af9" />
      <circle cx="21" cy="-9" r="2.5" fill="#facc15" />
    </g>
  );
}

/* ---------- Doplňky ---------- */
function Pillow({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x="0" y="0" width="42" height="34" rx="10" fill={c} opacity="0.85" />
      <rect x="4" y="4" width="34" height="26" rx="8" fill="none" stroke="#000" strokeOpacity="0.15" strokeWidth="2" />
      <path d="M6 6 L36 28 M36 6 L6 28" stroke="#000" strokeOpacity="0.08" strokeWidth="2" />
    </g>
  );
}

// Kočka Pog — sedí v křesle s hrnkem čaje
function LoungeCat() {
  const fur = '#151020', rim = 'rgba(163,122,249,0.5)';
  return (
    <g>
      <ellipse cx="60" cy="118" rx="40" ry="12" fill="#000" opacity="0.25" />
      {/* ocas */}
      <path d="M96 100 q30 -6 24 -34 q-10 -6 -10 8 q0 14 -20 18 Z" fill={fur} stroke={rim} strokeWidth="2" className="anim-sway" style={{ transformOrigin: '96px 100px' }} />
      {/* tělo */}
      <path d="M28 108 q-6 -46 32 -46 q38 0 32 46 q-4 12 -32 12 q-28 0 -32 -12 Z" fill={fur} stroke={rim} strokeWidth="2.5" />
      {/* ouška */}
      <path d="M40 44 l4 -22 16 14 Z" fill={fur} stroke={rim} strokeWidth="2" />
      <path d="M80 44 l-4 -22 -16 14 Z" fill={fur} stroke={rim} strokeWidth="2" />
      {/* hlava */}
      <ellipse cx="60" cy="52" rx="30" ry="27" fill={fur} stroke={rim} strokeWidth="2.5" />
      <ellipse cx="48" cy="50" rx="9" ry="11" fill="#fbbf24" /><ellipse cx="48" cy="51" rx="3.4" ry="7" fill="#120b22" />
      <ellipse cx="72" cy="50" rx="9" ry="11" fill="#fbbf24" /><ellipse cx="72" cy="51" rx="3.4" ry="7" fill="#120b22" />
      <circle cx="45" cy="45" r="2" fill="#fff" /><circle cx="69" cy="45" r="2" fill="#fff" />
      <g stroke="#8b7aa8" strokeWidth="2.4" strokeLinecap="round"><path d="M56 62 l4 4" /><path d="M64 62 l-4 4" /></g>
      <ellipse cx="38" cy="60" rx="5" ry="2.6" fill="#c084fc" opacity="0.25" />
      <ellipse cx="82" cy="60" rx="5" ry="2.6" fill="#c084fc" opacity="0.25" />
      {/* hrnek */}
      <g transform="translate(78, 92)">
        <rect x="0" y="0" width="20" height="16" rx="3" fill="#a37af9" />
        <path d="M20 3 q8 0 8 6 q0 6 -8 6" fill="none" stroke="#a37af9" strokeWidth="3" />
        <ellipse cx="10" cy="1" rx="10" ry="3" fill="#e5d9ff" />
        <path d="M6 -6 q2 -4 0 -8 M12 -6 q2 -4 0 -8" stroke="#c0a8fc" strokeWidth="1.5" fill="none" opacity="0.7" />
      </g>
      {/* tlapka */}
      <ellipse cx="44" cy="104" rx="9" ry="6" fill={fur} stroke={rim} strokeWidth="2" />
    </g>
  );
}
