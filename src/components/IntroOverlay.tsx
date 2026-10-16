'use client';

// Intro landing page: rozmazaná stránka pod overlayem, nad nadpisem se objeví
// profilovka bota, zespodu vyjede wordmark „PogXyz" (Unbounded), spodem
// PROBĚHNE kočka — a pak se všechno rozpustí a pozadí se zaostří.
//
// Kdy se hraje: jen při „nové návštěvě" (navigation type 'navigate' — zadání
// URL / vyhledání). REFRESH ('reload') a tlačítko zpět ('back_forward') intro
// přeskočí; návraty na homepage v rámci SPA hlídá modulová vlajka (na rozdíl
// od sessionStorage se resetuje plným načtením stránky — přesně jak chceme).
// Zásady (Emil): jedna orchestrovaná scéna, silný ease-out, klik = skip,
// reduced-motion = žádné intro.

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { PogCat } from './PogCat';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.77, 0, 0.175, 1];

// Přežije SPA navigace, resetuje se plným načtením dokumentu.
let playedThisDocument = false;

/** Jednoduchá silueta kočky v běhu (boční profil, cválající nohy přes CSS). */
function RunningCat() {
  return (
    <svg viewBox="0 0 140 80" className="h-16 w-auto sm:h-20" aria-hidden>
      <g className="cat-run-bob">
        {/* Ocas — nahoru a dozadu */}
        <path d="M18 38 C 4 30, 2 16, 12 10 C 16 7, 21 10, 18 15 C 12 22, 16 30, 26 34 Z" fill="#151020" stroke="rgba(163,122,249,0.45)" strokeWidth="2" />
        {/* Tělo */}
        <ellipse cx="62" cy="42" rx="40" ry="20" fill="#151020" stroke="rgba(163,122,249,0.45)" strokeWidth="2" />
        {/* Hlava */}
        <circle cx="106" cy="30" r="16" fill="#151020" stroke="rgba(163,122,249,0.45)" strokeWidth="2" />
        {/* Ouška */}
        <path d="M96 20 L 94 6 L 104 14 Z" fill="#151020" stroke="rgba(163,122,249,0.45)" strokeWidth="2" strokeLinejoin="round" />
        <path d="M112 17 L 116 4 L 121 16 Z" fill="#151020" stroke="rgba(163,122,249,0.45)" strokeWidth="2" strokeLinejoin="round" />
        {/* Oko — jantarové, svítí */}
        <circle cx="112" cy="28" r="3" fill="#fbbf24" />
        <circle cx="112" cy="28" r="1.2" fill="#100b1c" />
      </g>
      {/* Nohy — dvě skupiny v protifázi (cval) */}
      <g className="cat-leg-a" style={{ transformOrigin: '40px 52px' }}>
        <rect x="36" y="50" width="7" height="24" rx="3.5" fill="#151020" stroke="rgba(163,122,249,0.4)" strokeWidth="1.5" />
      </g>
      <g className="cat-leg-b" style={{ transformOrigin: '58px 54px' }}>
        <rect x="54" y="52" width="7" height="23" rx="3.5" fill="#151020" stroke="rgba(163,122,249,0.4)" strokeWidth="1.5" />
      </g>
      <g className="cat-leg-a" style={{ transformOrigin: '82px 54px' }}>
        <rect x="78" y="52" width="7" height="23" rx="3.5" fill="#151020" stroke="rgba(163,122,249,0.4)" strokeWidth="1.5" />
      </g>
      <g className="cat-leg-b" style={{ transformOrigin: '98px 50px' }}>
        <rect x="94" y="48" width="7" height="25" rx="3.5" fill="#151020" stroke="rgba(163,122,249,0.4)" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/** Obarvení prvního „o" jantarově (kočičí oko) — funguje pro PogXyz i Dashboard. */
function Wordmark({ text }: { text: string }) {
  const i = text.indexOf('o');
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="text-accent-400 drop-shadow-[0_0_18px_rgba(250,204,21,0.55)]">o</span>
      {text.slice(i + 1)}
    </>
  );
}

export function IntroOverlay({
  botAvatar,
  title = 'PogXyz',
  sub = '🐾 discord bot',
  subIsWordmark = false,
}: {
  botAvatar: string | null;
  /** Hlavní text intra (landing „PogXyz", dashboard „Dashboard"). */
  title?: string;
  /** Text pod nadpisem (landing kicker, dashboard „PogXyz"). */
  sub?: string;
  subIsWordmark?: boolean;
}) {
  const reduce = useReducedMotion();
  // SSR vykreslí overlay (první paint krytý) — klient rozhodne podle typu
  // navigace, jestli intro nechat běžet, nebo hned shodit.
  const [show, setShow] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let navType = 'navigate';
    try {
      const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      if (entry?.type) navType = entry.type;
    } catch {
      /* starý prohlížeč — chováme se jako navigate */
    }
    if (reduce || playedThisDocument || navType === 'reload' || navType === 'back_forward') {
      setShow(false);
      return;
    }
    playedThisDocument = true;
    const t1 = setTimeout(() => setLeaving(true), 3350); // vjezd + přeběh kočky + dovybarvení loaderu
    const t2 = setTimeout(() => setShow(false), 4150);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const finish = () => {
    setShow(false);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          role="presentation"
          onClick={finish}
          className="intro-failsafe fixed inset-0 z-[95] grid cursor-pointer place-items-center overflow-hidden bg-ink-950/60"
          style={{ backdropFilter: 'blur(18px)' }}
          exit={{ opacity: 0, backdropFilter: 'blur(0px)', transition: { duration: 0.65, ease: EASE_IN_OUT } }}
          aria-hidden
        >
          <div className="text-center">
            {/* Profilovka bota nad nadpisem */}
            {botAvatar && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 10 }}
                animate={
                  leaving
                    ? { opacity: 0, y: '-5vh', transition: { duration: 0.45, ease: EASE_IN_OUT } }
                    : { opacity: 1, scale: 1, y: 0, transition: { delay: 0.55, duration: 0.55, ease: EASE_OUT } }
                }
                className="mb-6 flex justify-center"
              >
                <Image
                  src={botAvatar}
                  alt=""
                  width={88}
                  height={88}
                  className="h-[72px] w-[72px] rounded-2xl ring-2 ring-brand-400/50 drop-shadow-[0_0_28px_rgba(139,92,246,0.55)] sm:h-[88px] sm:w-[88px]"
                  unoptimized
                  priority
                />
              </motion.div>
            )}

            <motion.div
              initial={{ y: '46vh', opacity: 0.4 }}
              animate={
                leaving
                  ? { y: '-6vh', opacity: 0, transition: { duration: 0.55, ease: EASE_IN_OUT } }
                  : { y: 0, opacity: 1, transition: { duration: 0.85, ease: EASE_OUT } }
              }
              className="wordmark select-none text-5xl font-bold tracking-tight text-white sm:text-7xl"
            >
              <Wordmark text={title} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={leaving ? { opacity: 0, transition: { duration: 0.3 } } : { opacity: 1, transition: { delay: 0.7, duration: 0.4 } }}
              className={
                subIsWordmark
                  ? 'wordmark mt-4 text-lg font-semibold tracking-tight text-slate-300 sm:text-xl'
                  : 'mt-4 font-mono text-[11px] uppercase tracking-[0.5em] text-slate-400'
              }
            >
              {subIsWordmark ? <Wordmark text={sub} /> : sub}
            </motion.div>

            {/* Loader ve stylu kočky: silueta se po dobu intra vybarvuje
                zdola nahoru (clip-path — GPU-friendly, žádné kolečko navíc). */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={leaving ? { opacity: 0, transition: { duration: 0.3 } } : { opacity: 1, transition: { delay: 0.85, duration: 0.4 } }}
              className="mt-8 flex justify-center"
              aria-hidden
            >
              <div className="relative h-16 w-16 sm:h-20 sm:w-20">
                <div className="absolute inset-0 opacity-20 grayscale">
                  <PogCat className="h-full w-full" />
                </div>
                <motion.div
                  className="absolute inset-0"
                  initial={{ clipPath: 'inset(100% 0 0 0)' }}
                  animate={leaving ? undefined : { clipPath: 'inset(0% 0 0 0)', transition: { delay: 0.9, duration: 2.3, ease: 'linear' } }}
                >
                  <PogCat className="h-full w-full" />
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Kočka proběhne spodem zleva doprava */}
          <motion.div
            className="pointer-events-none absolute bottom-[12%] left-0"
            initial={{ x: '-25vw' }}
            animate={leaving ? undefined : { x: '115vw', transition: { delay: 1.1, duration: 2.0, ease: [0.45, 0, 0.55, 1] } }}
            aria-hidden
          >
            <RunningCat />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
