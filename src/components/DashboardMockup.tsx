'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import type { Locale } from '@/lib/i18n';
import { PogCat } from './PogCat';

const T = {
  cs: {
    nav: ['Přehled', 'Statistiky', 'Nastavení', 'Tickety', 'Automod', 'Voice kanály', 'Příkazy', 'Leveling', 'Starboard', 'Uvítání'],
    heading: 'Přehled',
    sub: 'Tvůj server na první pohled',
    online: 'Bot online · 42 ms',
    stats: [
      { label: 'VAROVÁNÍ', value: '3' },
      { label: 'OTEVŘENÉ TICKETY', value: '2' },
      { label: 'ZPRÁV (14 D)', value: '1 284' },
      { label: 'ČLENŮ', value: '512' },
    ],
    tiles: [
      { icon: '🎫', name: 'Tickety', state: 'ON' },
      { icon: '🛡️', name: 'Automod', state: 'ON' },
      { icon: '🔊', name: 'Voice', state: 'ON' },
      { icon: '⭐', name: 'Starboard', state: '4★' },
    ],
    chart: 'Aktivita v chatu',
  },
  en: {
    nav: ['Overview', 'Statistics', 'Settings', 'Tickets', 'Automod', 'Voice channels', 'Commands', 'Leveling', 'Starboard', 'Welcome'],
    heading: 'Overview',
    sub: 'Your server at a glance',
    online: 'Bot online · 42 ms',
    stats: [
      { label: 'WARNINGS', value: '3' },
      { label: 'OPEN TICKETS', value: '2' },
      { label: 'MESSAGES (14D)', value: '1,284' },
      { label: 'MEMBERS', value: '512' },
    ],
    tiles: [
      { icon: '🎫', name: 'Tickets', state: 'ON' },
      { icon: '🛡️', name: 'Automod', state: 'ON' },
      { icon: '🔊', name: 'Voice', state: 'ON' },
      { icon: '⭐', name: 'Starboard', state: '4★' },
    ],
    chart: 'Chat activity',
  },
} as const;

const STAT_TONES = [
  'text-amber-300 bg-amber-500/10 ring-amber-400/20',
  'text-emerald-300 bg-emerald-500/10 ring-emerald-400/20',
  'text-sky-300 bg-sky-500/10 ring-sky-400/20',
  'text-brand-300 bg-brand-500/10 ring-brand-400/20',
];
const BARS = [34, 52, 41, 68, 47, 75, 58, 88, 63, 79, 94, 72];

/** Stylizované okno prohlížeče s dashboardem — scroll-vázané narovnání:
 *  na začátku je okno naklopené (rotateX) a při scrollu se dorovná do roviny.
 *  POZOR na blur textu: NIKDY sem nevracet `scale` ≠ 1 (rasterizace při
 *  zmenšení rozmazávala texty) — animuje se jen rotateX + y a rozsah končí
 *  brzy (start 0.55), takže po chvilce scrollu je transform identita a text
 *  ostrý. */
export function DashboardMockup({ lang }: { lang: Locale }) {
  const t = T[lang];
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.98', 'start 0.55'] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [11, 0]);

  return (
    <div className="relative mx-auto mt-20 max-w-4xl" style={{ perspective: 1400 }}>
      {/* Kočka vykukující zpoza okna */}
      <div className="absolute -top-[4.2rem] right-10 w-28 sm:w-32" aria-hidden>
        <PogCat className="w-full" />
      </div>
      <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-b from-brand-600/25 via-fuchsia-600/10 to-transparent blur-2xl" aria-hidden />

      <motion.div
        ref={ref}
        style={reduce ? undefined : { rotateX, transformOrigin: 'top center' }}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 56 }}
        whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 overflow-hidden rounded-2xl border border-white/10 bg-ink-950/95 shadow-2xl shadow-black/60 backdrop-blur"
      >
        {/* Lišta prohlížeče */}
        <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          </span>
          <span className="mx-auto flex items-center gap-1.5 rounded-lg bg-white/5 px-4 py-1 font-mono text-[11px] text-slate-400">
            <span aria-hidden>🔒</span> pogxyzbot.com/dashboard
          </span>
          <span className="w-12" aria-hidden />
        </div>

        <div className="flex">
          {/* Sidebar */}
          <div className="hidden w-44 shrink-0 border-r border-white/10 bg-white/[0.02] p-3 sm:block">
            <div className="flex items-center gap-2 px-2 pb-3">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-brand-500 text-[10px] font-bold text-white">P</span>
              <span className="text-xs font-bold text-white">Pogxyz</span>
            </div>
            {/* Kategorie se „načítají" postupně — stagger, až když je mockup vidět */}
            <motion.div
              className="space-y-0.5"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: 0.3 } } }}
            >
              {t.nav.map((item, i) => (
                <motion.div
                  key={item}
                  variants={{
                    hidden: reduce ? { opacity: 0 } : { opacity: 0, x: -10 },
                    show: reduce
                      ? { opacity: 1 }
                      : { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } },
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] ${
                    i === 0 ? 'bg-gradient-to-r from-brand-500/25 to-fuchsia-500/10 font-semibold text-white ring-1 ring-brand-400/30' : 'text-slate-500'
                  }`}
                >
                  {item}
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Obsah */}
          <div className="min-w-0 flex-1 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-white">{t.heading}</div>
                <div className="text-[10px] text-slate-500">{t.sub}</div>
              </div>
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25 sm:inline-flex">
                <span className="h-1 w-1 animate-pulse-slow rounded-full bg-emerald-400" aria-hidden />
                {t.online}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {t.stats.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={reduce ? undefined : { opacity: 0, y: 10 }}
                  whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.25 + i * 0.07, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                  className={`rounded-xl p-3 ring-1 ${STAT_TONES[i]}`}
                >
                  <div className="text-lg font-extrabold text-white">{s.value}</div>
                  <div className="mt-0.5 text-[8px] font-semibold tracking-wider opacity-80">{s.label}</div>
                </motion.div>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {t.tiles.map((tile, i) => (
                <motion.div
                  key={tile.name}
                  initial={reduce ? undefined : { opacity: 0, y: 10 }}
                  whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5 + i * 0.07, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                >
                  <span className="flex items-center gap-1.5 text-[10px] text-slate-300">
                    <span aria-hidden>{tile.icon}</span> {tile.name}
                  </span>
                  <span className="rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[8px] font-bold text-emerald-300">{tile.state}</span>
                </motion.div>
              ))}
            </div>

            {/* Mini graf — sloupce rostou přes scaleY (GPU) */}
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{t.chart}</div>
              <div className="mt-2 flex h-16 items-end gap-1.5">
                {BARS.map((h, i) => (
                  <motion.div
                    key={i}
                    initial={reduce ? undefined : { scaleY: 0 }}
                    whileInView={reduce ? undefined : { scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.7 + i * 0.045, duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                    style={{ height: `${h}%`, transformOrigin: 'bottom' }}
                    className="flex-1 rounded-sm bg-gradient-to-t from-brand-600 to-fuchsia-400/80"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
