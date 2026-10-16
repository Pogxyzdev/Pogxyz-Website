'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from 'motion/react';
import { Eyebrow } from './Eyebrow';

/**
 * Velké prohlášení, které se „rozsvěcí" slovo po slovu při scrollování
 * (styl Technified/Linear). Jen opacity → plynulé, GPU-friendly.
 */
function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block">
      {children}&nbsp;
    </motion.span>
  );
}

export function ScrollStatement({ n, eyebrow, text }: { n: string; eyebrow: string; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = text.split(' ');

  return (
    <section className="relative py-28">
      <div className="container-page">
        <Eyebrow n={n}>{eyebrow}</Eyebrow>
        {reduce ? (
          <p className="mt-6 max-w-4xl text-3xl font-bold leading-snug tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">{text}</p>
        ) : (
          <p ref={ref} className="mt-6 max-w-4xl text-3xl font-bold leading-snug tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
            {words.map((w, i) => (
              <Word key={`${w}-${i}`} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
                {w}
              </Word>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
