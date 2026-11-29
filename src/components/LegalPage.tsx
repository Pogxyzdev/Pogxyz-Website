import {getLocale} from '@/lib/i18n-server';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Jednotný vzhled pro právní stránky (Podmínky, Soukromí). */
export async function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro?: string;
  children: ReactNode;
}) {
  const en=(await getLocale())==='en';
  return (
    <main className="relative min-h-screen px-5 py-16">
      {/* jemné barevné pozadí */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-brand-600/10 blur-3xl" />
        <div className="absolute right-1/5 top-1/2 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-3xl" />
      </div>
      <div className="winter-document mx-auto w-full max-w-3xl">
        <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-white">{en?'← Back to home':'← Zpět na úvod'}</Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
          🗓️ {en?'Last updated:':'Poslední aktualizace:'} <span className="font-medium text-slate-300">{updated}</span>
        </p>
        {intro && <p className="mt-5 text-sm leading-relaxed text-slate-300/90">{intro}</p>}
        <div className="prose-legal mt-10 space-y-6">{children}</div>
      </div>
    </main>
  );
}

const TONES = [
  'bg-brand-500/15 text-brand-200 ring-brand-400/25',
  'bg-emerald-500/15 text-emerald-200 ring-emerald-400/25',
  'bg-accent-400/15 text-accent-200 ring-accent-400/25',
  'bg-fuchsia-500/15 text-fuchsia-200 ring-fuchsia-400/25',
  'bg-sky-500/15 text-sky-200 ring-sky-400/25',
  'bg-rose-500/15 text-rose-200 ring-rose-400/25',
];

export function LegalSection({
  icon = '📄',
  tone = 0,
  title,
  children,
}: {
  icon?: string;
  tone?: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <div className="flex items-center gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg ring-1 ${TONES[tone % TONES.length]}`} aria-hidden>
          {icon}
        </span>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-400">{children}</div>
    </section>
  );
}

/** Odrážka s emoji místo klasického puntíku. */
export function LegalItem({ icon = '•', children }: { icon?: string; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="shrink-0" aria-hidden>{icon}</span>
      <span>{children}</span>
    </li>
  );
}
