// =====================================================================
//  Sdílené motion presety (filozofie Emila Kowalského)
//  Jedna sada easing křivek + springů, ať je celý web pohybově konzistentní.
//  Barvy značky: fialová #8b5cf6 · fuchsiová · jantarová (oči kočky).
// =====================================================================
import type { Variants, Transition } from 'motion/react';

// Silné easing křivky (vestavěné CSS/JS jsou příliš slabé).
export const EASE = {
  out: [0.23, 1, 0.32, 1] as const, // enter, hover — startuje rychle, responzivní
  inOut: [0.77, 0, 0.175, 1] as const, // pohyb/morph na obrazovce
  drawer: [0.32, 0.72, 0, 1] as const, // iOS-like (sheet, drawer)
} as const;

// Springy dle Apple přístupu (snazší na uvažování než stiffness/damping).
export const SPRING = {
  // jemný, na vstupy karet a plovoucí prvky
  soft: { type: 'spring', duration: 0.5, bounce: 0.18 } as Transition,
  // hravější přestřel pro badge/ikony
  bouncy: { type: 'spring', duration: 0.55, bounce: 0.35 } as Transition,
  // svižná odezva pro drag / interaktivní tahání
  snappy: { type: 'spring', stiffness: 400, damping: 30 } as Transition,
  // pro useSpring u mouse-tracking prvků
  cursor: { stiffness: 120, damping: 14, mass: 0.4 } as const,
};

// Čistý fade-up — jen opacity + translateY (GPU, plynulé; žádný filter).
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1 },
};

// Rodič pro stagger dětí (kaskáda 30–80 ms mezi prvky).
export const staggerParent = (stagger = 0.06, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger, delayChildren } },
});

// Standardní přechod pro enter animace.
export const enterT: Transition = { duration: 0.55, ease: EASE.out };

// Doby (v sekundách) sladěné s CSS tokeny v globals.css.
export const DUR = { press: 0.14, fast: 0.18, base: 0.24, slow: 0.32 } as const;
