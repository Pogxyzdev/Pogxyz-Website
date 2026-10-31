'use client';
import { useEffect, useState } from 'react';
import { useWebLocale } from './LocaleProvider';

const LINES = {
  cs: ['Připravuji všechno pro tebe…', 'Kočka hledá správné kanály…', 'Leštím tlačítka…', 'Skoro tam…'],
  en: ['Getting everything ready…', 'The cat is finding the right channels…', 'Polishing the buttons…', 'Almost there…'],
};

/** Značkový loader celé stránky — logo, obíhající prstenec, průběh a střídající se hlášky. */
export function PageLoader() {
  const lang = useWebLocale() === 'en' ? 'en' : 'cs';
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % LINES[lang].length), 1600);
    return () => clearInterval(t);
  }, [lang]);
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="page-loader-mark" aria-hidden>
        <span className="page-loader-orbit" />
        <span className="page-loader-glow" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pogxyz-logo.png" alt="" width={64} height={64} />
      </div>
      <div className="page-loader-bar" aria-hidden><i /></div>
      <p key={i} className="page-loader-text">{LINES[lang][i]}</p>
    </div>
  );
}

/** Kostra dashboardu — stejné rozložení jako hotová stránka, ať přechod nepůsobí jako skok. */
export function DashboardSkeleton() {
  return (
    <div className="dash-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Načítání…</span>
      <aside className="dash-skeleton-side">
        <div className="sk sk-brand" />
        <div className="sk sk-server" />
        {Array.from({ length: 9 }, (_, n) => <div key={n} className="sk sk-nav" style={{ width: `${62 + ((n * 17) % 30)}%` }} />)}
      </aside>
      <main className="dash-skeleton-main">
        <div className="sk sk-topbar" />
        <div className="sk sk-title" />
        <div className="sk sk-sub" />
        <div className="dash-skeleton-cards">{Array.from({ length: 4 }, (_, n) => <div key={n} className="sk sk-card" />)}</div>
        <div className="dash-skeleton-grid"><div className="sk sk-panel" /><div className="sk sk-panel" /></div>
      </main>
    </div>
  );
}
