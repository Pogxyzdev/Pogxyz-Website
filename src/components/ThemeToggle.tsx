'use client';
import {useWebLocale} from './LocaleProvider';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SPRING } from '@/lib/motion';

export type Theme = 'dark' | 'light';

function applyTheme(t: Theme) {
  if (t === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem('pog_theme', t);
  } catch {
    /* soukromý režim — vydržíme do refreshe */
  }
}

/**
 * Přepínač dark/light — kočičí oko: ve tmě svítí jantarové oko s měsíčním
 * srpkem, ve dne se „rozsvítí" sluníčko. Stav žije v data-theme na <html>
 * (nastavuje ho i anti-flash skript v layoutu) + localStorage.
 */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const en=useWebLocale()==='en';
  // Před hydratací nevíme, co je v localStorage — vykreslíme až po mountu.
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    applyTheme(next);
  };

  const light = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={en ? (light?'Switch to dark mode':'Switch to light mode') : (light ? 'Přepnout na tmavý režim' : 'Přepnout na světlý režim')}
      title={en ? (light?'Dark mode':'Light mode') : (light ? 'Tmavý režim' : 'Světlý režim')}
      className={`relative grid h-9 w-9 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-brand-400/40 hover:text-white ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === null ? (
          <span key="ssr" className="h-4 w-4" aria-hidden />
        ) : light ? (
          <motion.svg
            key="sun"
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px] text-amber-500"
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={SPRING.bouncy}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden
          >
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19" />
          </motion.svg>
        ) : (
          <motion.svg
            key="moon"
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px] text-accent-300"
            initial={{ rotate: 90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0.4, opacity: 0 }}
            transition={SPRING.bouncy}
            fill="currentColor"
            aria-hidden
          >
            <path d="M20.6 14.2A8.6 8.6 0 0 1 9.8 3.4a8.6 8.6 0 1 0 10.8 10.8Z" />
            <circle cx="17.5" cy="6" r="0.9" className="animate-pulse-slow" />
            <circle cx="20.5" cy="9.5" r="0.6" />
          </motion.svg>
        )}
      </AnimatePresence>
    </button>
  );
}
