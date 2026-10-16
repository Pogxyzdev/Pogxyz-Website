'use client';

import { useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IconDashboard, IconFileText, IconShieldCheck } from '@/components/icons';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: { overview: 'Přehled', apps: 'Nábory', appsBadge: (n: number) => `${n}` },
  en: { overview: 'Overview', apps: 'Applications', appsBadge: (n: number) => `${n}` },
} as const;

/** Boční panel staff sekce — přepíná Přehled / Nábory (Applications). */
export function StaffShell({
  lang, overview, applications, pendingCount, journal, maintenance, gate,
}: {
  lang: Locale;
  overview: ReactNode;
  journal: ReactNode;
  maintenance: ReactNode;
  applications: ReactNode;
  gate: ReactNode | null;
  pendingCount: number;
}) {
  const t = T[lang];
  const [tab, setTab] = useState<'overview' | 'apps' | 'journal' | 'maintenance' | 'gate'>('overview');
  const items = [
    { id: 'overview' as const, icon: <IconDashboard width={18} height={18}/>, label: t.overview },
    { id: 'maintenance' as const, icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m14 4 6 6-3 3-6-6zM12 10 3 19l2 2 9-9M16 2l6 6"/></svg>, label: lang === 'cs' ? 'Údržba' : 'Maintenance' },
    // Vrátný (přístupy na testovací server) vidí jen head admini.
    ...(gate != null ? [{ id: 'gate' as const, icon: <IconShieldCheck width={18} height={18}/>, label: lang === 'cs' ? 'Vrátný' : 'Gatekeeper' }] : []),
    { id: 'apps' as const, icon: <IconFileText width={18} height={18}/>, label: t.apps, badge: pendingCount },
    { id: 'journal' as const, icon: <IconFileText width={18} height={18}/>, label: lang==='cs'?'Provozní deník':'Operations journal' },
  ];

  const NavButton = ({ item }: { item: (typeof items)[number] }) => (
    <button
      onClick={() => setTab(item.id)}
      aria-current={tab === item.id ? 'page' : undefined}
      className={`relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
        tab === item.id ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'
      }`}
    >
      {tab === item.id && (
        <motion.span layoutId="staff-tab-pill" className="absolute inset-0 rounded-xl bg-brand-500/15 ring-1 ring-brand-400/30" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
      )}
      <span className="relative" aria-hidden>{item.icon}</span>
      <span className="relative">{item.label}</span>
      {item.badge != null && item.badge > 0 && (
        <span className="relative ml-auto rounded-full bg-brand-400/20 px-2 py-0.5 text-[11px] font-bold text-brand-200 ring-1 ring-brand-400/30">{t.appsBadge(item.badge)}</span>
      )}
    </button>
  );

  return (
    <div className="staff-shell flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Boční panel (desktop) / horní lišta (mobil) */}
      <aside className="shrink-0 lg:sticky lg:top-24 lg:w-52">
        <p className="staff-nav-caption">{lang === 'cs' ? 'PRACOVNÍ PROSTOR' : 'WORKSPACE'}</p><nav className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2 backdrop-blur lg:flex-col">
          {items.map((item) => (
            <NavButton key={item.id} item={item} />
          ))}
        </nav>
      </aside>

<div className="staff-sidebar-note lg:hidden" />
      {/* Obsah */}
      <div className="min-w-0 flex-1"><div className="staff-section-heading"><h2>{tab === 'overview' ? (lang === 'cs' ? 'Provoz botů' : 'Bot operations') : tab==='journal' ? (lang==='cs'?'Provozní deník':'Operations journal') : tab === 'maintenance' ? (lang === 'cs' ? 'Údržba' : 'Maintenance') : tab === 'gate' ? (lang === 'cs' ? 'Vrátný testovacího serveru' : 'Test server gatekeeper') : t.apps}</h2><p>{tab === 'overview' ? (lang === 'cs' ? 'Stav služeb, správa serverů a provozní nastavení.' : 'Service health, server management and operational settings.') : tab==='journal' ? (lang==='cs'?'Předání směny, provozní poznámky a historie ovládání botů.':'Shift handovers, operational notes and bot control history.') : tab === 'maintenance' ? (lang === 'cs' ? 'Provozní oznámení pro návštěvníky a správce serverů.' : 'Service announcements for visitors and server managers.') : tab === 'gate' ? (lang === 'cs' ? 'Generování přístupů pro ověřování nových členů.' : 'Issuing credentials for verifying new members.') : (lang === 'cs' ? `Přihlášky čekající na posouzení: ${pendingCount}` : `Applications awaiting review: ${pendingCount}`)}</p></div>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
            {tab === 'overview' ? overview : tab==='journal' ? journal : tab === 'maintenance' ? maintenance : tab === 'gate' ? gate : applications}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
