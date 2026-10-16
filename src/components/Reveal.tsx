'use client';

import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { ReactNode } from 'react';
import { EASE } from '@/lib/motion';

/**
 * Plynulé odhalení obsahu při scrollování do viewportu.
 * — jen opacity + translateY (běží na GPU → máslově plynulé, žádný filter)
 * — silná ease-out křivka (Emil Kowalski): startuje rychle, působí responzivně
 * — respektuje prefers-reduced-motion (necháme jen opacity, bez pohybu)
 */
export function Reveal({
  children,
  delay = 0,
  className,
  y = 20,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const reduce = useReducedMotion();
  const variants: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, y },
    visible: reduce ? { opacity: 1 } : { opacity: 1, y: 0 },
  };
  return (
    <motion.div
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55, delay, ease: EASE.out }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Kontejner, jehož přímí potomci obalení <RevealItem> naskáčou v kaskádě.
 * Stagger 30–80 ms je dekorativní — nikdy neblokuje interakci.
 */
export function RevealGroup({
  children,
  className,
  stagger = 0.06,
  delayChildren = 0,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren } } }}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({ children, className, y = 14 }: { children: ReactNode; className?: string; y?: number }) {
  const reduce = useReducedMotion();
  const variants: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, y },
    visible: reduce ? { opacity: 1 } : { opacity: 1, y: 0 },
  };
  return (
    <motion.div className={className} variants={variants} transition={{ duration: 0.45, ease: EASE.out }}>
      {children}
    </motion.div>
  );
}
