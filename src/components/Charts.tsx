'use client';

import { motion } from 'motion/react';
import type { Locale } from '@/lib/i18n';
import { EASE } from '@/lib/motion';

// Barvy + popisky typů moderačních akcí (přístupné, vzájemně rozlišitelné).
const TYPE_META: Record<string, { color: string; cs: string; en: string }> = {
  BAN: { color: '#fb7185', cs: 'Bany', en: 'Bans' },
  KICK: { color: '#facc15', cs: 'Kicky', en: 'Kicks' },
  MUTE: { color: '#38bdf8', cs: 'Umlčení', en: 'Mutes' },
  UNMUTE: { color: '#22d3ee', cs: 'Zrušení mute', en: 'Unmutes' },
  WARN: { color: '#a78bfa', cs: 'Varování', en: 'Warns' },
  CLEARWARNS: { color: '#34d399', cs: 'Smazání varování', en: 'Cleared warns' },
  CLEAR: { color: '#e879f9', cs: 'Mazání zpráv', en: 'Purges' },
  UNBAN: { color: '#4ade80', cs: 'Unbany', en: 'Unbans' },
};
const metaFor = (type: string) => TYPE_META[type] ?? { color: '#94a3b8', cs: type, en: type };
const labelFor = (type: string, lang: Locale) => (lang === 'cs' ? metaFor(type).cs : metaFor(type).en);
const fmtDay = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${Number(d)}.${Number(m)}.`;
};
const fmtN = (n: number, lang: Locale) => n.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB');

/** Bublina tooltopu nad sloupcem (objeví se na hover). */
function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-ink-900/95 px-2 py-1 text-[10px] font-medium text-white opacity-0 shadow-lg shadow-black/40 backdrop-blur transition-opacity duration-150 group-hover:opacity-100">
      {children}
    </div>
  );
}

/** Vodicí linky s popisky hodnot (max / polovina). */
function GridLines({ max, lang }: { max: number; lang: Locale }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6" aria-hidden>
      {[1, 0.5].map((f) => (
        <div key={f} className="absolute inset-x-0 flex items-center gap-2" style={{ top: `${(1 - f) * 100}%` }}>
          <span className="w-7 shrink-0 text-right text-[9px] tabular-nums leading-none text-slate-600">{fmtN(Math.round(max * f), lang)}</span>
          <div className="h-px flex-1 border-t border-dashed border-white/10" />
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2">
        <span className="w-7 shrink-0 text-right text-[9px] leading-none text-slate-600">0</span>
        <div className="h-px flex-1 border-t border-white/10" />
      </div>
    </div>
  );
}

/** Sloupcový graf — počet za den (14 dní). Gridlines, tooltip, scaleY animace. */
export function BarChart({ data, lang }: { data: { date: string; total: number }[]; lang: Locale }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  const total = data.reduce((a, d) => a + d.total, 0);
  const hasData = total > 0;

  return (
    <div>
      <div className="relative">
        <GridLines max={max} lang={lang} />
        <div className="ml-9 flex h-40 items-end gap-1.5 pb-6">
          {data.map((d, i) => {
            const hPct = Math.max((d.total / max) * 100, d.total > 0 ? 5 : 2);
            return (
              <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
                <Tip>
                  {fmtDay(d.date)} · <span className="text-brand-300">{fmtN(d.total, lang)}</span>
                </Tip>
                <motion.div
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.03, duration: 0.5, ease: EASE.out }}
                  style={{ height: `${hPct}%`, transformOrigin: 'bottom' }}
                  className={`w-full rounded-md ${d.total > 0 ? 'bg-gradient-to-t from-brand-600 to-brand-400 group-hover:from-brand-500 group-hover:to-fuchsia-300' : 'bg-white/5'} transition-colors duration-150`}
                />
                <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] tabular-nums text-slate-500 ${i % 2 === 1 ? 'hidden sm:block' : ''}`}>
                  {fmtDay(d.date)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-slate-500">
        {hasData
          ? lang === 'cs'
            ? <>Celkem <span className="font-semibold text-slate-300">{fmtN(total, lang)}</span> za 14 dní</>
            : <>Total <span className="font-semibold text-slate-300">{fmtN(total, lang)}</span> in 14 days</>
          : lang === 'cs'
            ? 'Zatím žádná data — statistiky se sbírají od teď.'
            : 'No data yet — stats are collected from now on.'}
      </p>
    </div>
  );
}

/** Prstencový graf — rozložení akcí podle typu. */
export function DonutChart({ data, total, lang }: { data: { type: string; count: number }[]; total: number; lang: Locale }) {
  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
        <div className="grid h-32 w-32 place-items-center rounded-full border-8 border-white/5">
          <span className="text-xs text-slate-500">0</span>
        </div>
        <p className="text-xs text-slate-500">{lang === 'cs' ? 'Zatím žádné akce.' : 'No actions yet.'}</p>
      </div>
    );
  }

  let acc = 0;
  const stops: string[] = [];
  for (const seg of data) {
    const start = (acc / total) * 360;
    acc += seg.count;
    const end = (acc / total) * 360;
    stops.push(`${metaFor(seg.type).color} ${start}deg ${end}deg`);
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <motion.div
        initial={{ rotate: -90, scale: 0.85, opacity: 0 }}
        whileInView={{ rotate: 0, scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        className="relative h-40 w-40 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${stops.join(', ')})` }}
      >
        <div className="absolute inset-[14%] grid place-items-center rounded-full bg-ink-900">
          <div className="text-center">
            <div className="text-2xl font-extrabold text-white">{fmtN(total, lang)}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">{lang === 'cs' ? 'akcí' : 'actions'}</div>
          </div>
        </div>
      </motion.div>

      <ul className="min-w-[8rem] space-y-1.5">
        {data.map((seg, i) => (
          <motion.li
            key={seg.type}
            initial={{ opacity: 0, x: -6 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="group flex items-center gap-2 rounded-lg px-1.5 py-0.5 text-sm transition-colors hover:bg-white/5"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: metaFor(seg.type).color }} />
            <span className="text-slate-300">{labelFor(seg.type, lang)}</span>
            <span className="ml-auto font-semibold tabular-nums text-white">{seg.count}</span>
            <span className="w-9 text-right text-xs tabular-nums text-slate-500">{Math.round((seg.count / total) * 100)}%</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** Plošný graf — vývoj počtu členů. Hladká křivka + gridlines + poslední hodnota. */
export function AreaChart({ values, lang }: { values: (number | null)[]; lang: Locale }) {
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
  if (pts.length < 2) {
    return <p className="py-10 text-center text-xs text-slate-500">{lang === 'cs' ? 'Sbíráme data o členech — graf naskočí během pár dní.' : 'Collecting member data — the chart appears in a few days.'}</p>;
  }
  const W = 560, H = 150, pad = 12;
  const vals = pts.map((p) => p.v);
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - (v - min) / range) * (H - 2 * pad);

  // Hladká křivka (Catmull-Rom → kubické Béziery) — čitelnější než lomená čára.
  const P = pts.map((p) => ({ x: x(p.i), y: y(p.v) }));
  let line = `M${P[0].x.toFixed(1)},${P[0].y.toFixed(1)}`;
  for (let k = 0; k < P.length - 1; k++) {
    const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    line += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  const area = `${line} L${P[P.length - 1].x.toFixed(1)},${H - pad} L${P[0].x.toFixed(1)},${H - pad} Z`;
  const last = pts[pts.length - 1];

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={lang === 'cs' ? 'Vývoj počtu členů' : 'Member count over time'}>
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(139,92,246,0.35)" />
            <stop offset="100%" stopColor="rgba(139,92,246,0)" />
          </linearGradient>
        </defs>
        {/* vodicí linky */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad} x2={W - pad} y1={pad + f * (H - 2 * pad)} y2={pad + f * (H - 2 * pad)} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 5" />
        ))}
        <motion.path d={area} fill="url(#area-fill)" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6 }} />
        <motion.path d={line} fill="none" stroke="#a37af9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1, ease: 'easeInOut' }} />
        <motion.circle cx={x(last.i)} cy={y(last.v)} r="4.5" fill="#c0a8fc" stroke="#0c0a10" strokeWidth="2" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.9, type: 'spring', stiffness: 300, damping: 18 }} />
      </svg>
      <div className="mt-2 flex justify-between text-xs text-slate-500">
        <span>min {fmtN(min, lang)}</span>
        <span>max {fmtN(max, lang)}</span>
        <span className="rounded-full bg-brand-500/15 px-2 py-0.5 font-semibold text-brand-200 ring-1 ring-brand-400/25">
          {lang === 'cs' ? 'nyní' : 'now'} {fmtN(last.v, lang)}
        </span>
      </div>
    </div>
  );
}

/** Seskupené sloupce — příchody (zeleně) vs odchody (červeně) za den. */
export function GrowthBars({ days, joins, leaves, lang }: { days: string[]; joins: number[]; leaves: number[]; lang: Locale }) {
  const max = Math.max(1, ...joins, ...leaves);
  const totalJ = joins.reduce((a, b) => a + b, 0);
  const totalL = leaves.reduce((a, b) => a + b, 0);
  const hasData = totalJ > 0 || totalL > 0;

  return (
    <div>
      <div className="flex h-36 items-end gap-2">
        {days.map((d, i) => (
          <div key={d} className="group relative flex h-full flex-1 flex-col justify-end">
            <Tip>
              {fmtDay(d)} · <span className="text-emerald-300">+{joins[i]}</span> / <span className="text-rose-300">−{leaves[i]}</span>
            </Tip>
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              <motion.div
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.03, duration: 0.5, ease: EASE.out }}
                style={{ height: `${Math.max((joins[i] / max) * 100, joins[i] > 0 ? 4 : 0)}%`, transformOrigin: 'bottom' }}
                className="w-2 rounded-t bg-emerald-400 group-hover:bg-emerald-300"
              />
              <motion.div
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.03 + 0.05, duration: 0.5, ease: EASE.out }}
                style={{ height: `${Math.max((leaves[i] / max) * 100, leaves[i] > 0 ? 4 : 0)}%`, transformOrigin: 'bottom' }}
                className="w-2 rounded-t bg-rose-400 group-hover:bg-rose-300"
              />
            </div>
            <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] tabular-nums text-slate-500 ${i % 2 === 1 ? 'hidden sm:block' : ''}`}>{fmtDay(d)}</span>
          </div>
        ))}
      </div>
      <div className="mt-8 flex items-center justify-center gap-5 text-xs">
        <span className="flex items-center gap-1.5 text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          {lang === 'cs' ? 'Příchody' : 'Joins'} <span className="font-semibold tabular-nums text-emerald-300">+{fmtN(totalJ, lang)}</span>
        </span>
        <span className="flex items-center gap-1.5 text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          {lang === 'cs' ? 'Odchody' : 'Leaves'} <span className="font-semibold tabular-nums text-rose-300">−{fmtN(totalL, lang)}</span>
        </span>
      </div>
      {!hasData && <p className="mt-1 text-center text-xs text-slate-500">{lang === 'cs' ? 'Zatím žádné příchody ani odchody.' : 'No joins or leaves yet.'}</p>}
    </div>
  );
}

/** Aktivita podle hodin dne — 24 sloupců; UTC data posouváme na časové pásmo
 *  prohlížeče (bot ukládá UTC hodiny). Zvýrazní nejaktivnější hodinu. */
export function HourBars({ valuesUtc, lang }: { valuesUtc: number[]; lang: Locale }) {
  const offset = -new Date().getTimezoneOffset() / 60; // CZ léto = +2
  const values = Array.from({ length: 24 }, (_, local) => {
    const utc = (((local - offset) % 24) + 24) % 24;
    return valuesUtc[utc] ?? 0;
  });
  const max = Math.max(1, ...values);
  const peak = values.indexOf(Math.max(...values));
  const total = values.reduce((s, x) => s + x, 0);
  if (total === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">{lang === 'cs' ? 'Zatím žádná data — sbírají se od nasazení nové verze bota.' : 'No data yet — collected since the new bot version was deployed.'}</p>;
  }
  return (
    <div>
      <div className="flex h-28 items-end gap-1">
        {values.map((v, h) => (
          <div key={h} className="group relative flex-1">
            <Tip>
              {String(h).padStart(2, '0')}:00 · {v.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}
            </Tip>
            <motion.div
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ delay: h * 0.02, duration: 0.45, ease: EASE.out }}
              style={{ height: `${Math.max(4, (v / max) * 100)}%`, transformOrigin: 'bottom' }}
              className={`w-full rounded-sm ${h === peak ? 'bg-gradient-to-t from-accent-500 to-accent-300' : 'bg-gradient-to-t from-brand-600 to-brand-400/70'}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[9px] text-slate-500">
        <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {lang === 'cs' ? `⚡ Nejrušněji je kolem ${String(peak).padStart(2, '0')}:00` : `⚡ Busiest around ${String(peak).padStart(2, '0')}:00`}
      </p>
    </div>
  );
}

/** Top kanály podle počtu zpráv — řádky s animovaným pruhem (scaleX). */
export function TopChannels({ items, lang }: { items: { name: string; count: number }[]; lang: Locale }) {
  if (!items.length) {
    return <p className="py-6 text-center text-sm text-slate-500">{lang === 'cs' ? 'Zatím žádná data — sbírají se od nasazení nové verze bota.' : 'No data yet — collected since the new bot version was deployed.'}</p>;
  }
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="space-y-2.5">
      {items.map((it, i) => (
        <div key={it.name + i}>
          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium text-slate-300">{it.name}</span>
            <span className="shrink-0 tabular-nums text-slate-500">{it.count.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/5">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.55, ease: EASE.out }}
              style={{ width: `${(it.count / max) * 100}%`, transformOrigin: 'left' }}
              className={`h-full rounded-full ${i === 0 ? 'bg-gradient-to-r from-accent-400 to-accent-300' : 'bg-gradient-to-r from-brand-500 to-fuchsia-400'}`}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
