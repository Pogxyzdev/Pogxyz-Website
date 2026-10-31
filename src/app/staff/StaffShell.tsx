'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { signOut } from 'next-auth/react';
import { IconDashboard, IconFileText, IconShieldCheck, IconCpu, IconBook, IconLogOut, IconArrowLeft, IconExternal } from '@/components/icons';
import { LangSwitch } from '@/components/LangSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LocalClock } from '@/components/LocalClock';
import { EASE } from '@/lib/motion';
import type { Locale } from '@/lib/i18n';
import type { BotStatus } from '@/lib/redis';
import { StaffHome, type StaffHomeData, type TelemetrySample } from './StaffHome';
import '../dashboard/[guildId]/dashboard-controls.css';
import './staff-console.css';

export type StaffTab = 'home' | 'ops' | 'apps' | 'maintenance' | 'gate' | 'journal';
export type StaffRole = 'head' | 'senior' | 'staff';

const ROLE_LABEL: Record<StaffRole, { cs: string; en: string }> = {
  head: { cs: 'Head admin', en: 'Head admin' },
  senior: { cs: 'Senior staff', en: 'Senior staff' },
  staff: { cs: 'Staff', en: 'Staff' },
};

const HEADINGS: Record<StaffTab, { cs: [string, string]; en: [string, string] }> = {
  home: { cs: ['Velín', 'Co se právě děje a co potřebuje tvoji pozornost.'], en: ['Control room', 'What is happening right now and what needs your attention.'] },
  ops: { cs: ['Provoz bota', 'Stav služeb, ovládání, servery, chyby a globální nastavení.'], en: ['Bot operations', 'Service health, controls, servers, errors and global settings.'] },
  maintenance: { cs: ['Údržba', 'Provozní oznámení pro návštěvníky a správce serverů.'], en: ['Maintenance', 'Service announcements for visitors and server managers.'] },
  gate: { cs: ['Vrátný testovacího serveru', 'Generování přístupů pro ověřování nových členů.'], en: ['Test server gatekeeper', 'Issuing credentials for verifying new members.'] },
  apps: { cs: ['Nábory', 'Formuláře, přihlášky a rozhodování týmu.'], en: ['Applications', 'Forms, submissions and team decisions.'] },
  journal: { cs: ['Provozní deník', 'Předání směny, provozní poznámky a historie zásahů.'], en: ['Operations journal', 'Shift handovers, operational notes and action history.'] },
};

export function botState(status: BotStatus | null, now = Date.now()): 'online' | 'maint' | 'offline' {
  if (!status || now - status.ts > 90_000) return 'offline';
  return status.maintenance ? 'maint' : 'online';
}

export function StaffShell({
  lang, identity, bot, home, ops, applications, journal, maintenance, gate, pendingCount,
}: {
  lang: Locale;
  identity: { name: string; image: string | null; role: StaffRole };
  bot: { name: string; avatar: string | null };
  home: StaffHomeData;
  ops: ReactNode;
  journal: ReactNode;
  maintenance: ReactNode;
  applications: ReactNode;
  gate: ReactNode | null;
  pendingCount: number;
}) {
  const cs = lang === 'cs';
  const router = useRouter();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<StaffTab>('home');
  const [live, setLive] = useState(true);
  const [samples, setSamples] = useState<TelemetrySample[]>([]);
  const lastTs = useRef(0);

  const valid = (id: string): id is StaffTab => ['home', 'ops', 'apps', 'maintenance', 'journal', ...(gate != null ? ['gate'] : [])].includes(id);
  useEffect(() => {
    const read = () => { const id = window.location.hash.slice(1); if (valid(id)) setTab(id); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const go = (id: StaffTab) => {
    setTab(id);
    window.history.replaceState(null, '', `#${id}`);
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  // Živá data: obnova každých 15 s a telemetrie z heartbeatů za dobu otevření stránky.
  useEffect(() => {
    if (!live) return;
    const i = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(i);
  }, [router, live]);
  useEffect(() => {
    const s = home.status;
    if (!s || s.ts === lastTs.current || Date.now() - s.ts > 90_000) return;
    lastTs.current = s.ts;
    setSamples((old) => [...old, { ts: s.ts, ping: s.ping, mem: s.mem }].slice(-40));
  }, [home.status]);

  // Stav závisí na aktuálním čase — vyhodnotíme ho až v prohlížeči (bez hydratační chyby).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const state = mounted ? botState(home.status) : 'offline';
  const stateLabel = { online: cs ? 'Bot online' : 'Bot online', maint: cs ? 'Údržba' : 'Maintenance', offline: cs ? 'Bot offline' : 'Bot offline' }[state];

  const groups: { label: string; items: { id: StaffTab; label: string; icon: ReactNode; badge?: number }[] }[] = [
    { label: cs ? 'Přehled' : 'Overview', items: [{ id: 'home', label: cs ? 'Velín' : 'Control room', icon: <IconDashboard width={17} height={17} /> }] },
    {
      label: cs ? 'Provoz' : 'Operations',
      items: [
        { id: 'ops', label: cs ? 'Provoz bota' : 'Bot operations', icon: <IconCpu width={17} height={17} />, badge: home.errors24h || undefined },
        { id: 'maintenance', label: cs ? 'Údržba' : 'Maintenance', icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m14 4 6 6-3 3-6-6zM12 10 3 19l2 2 9-9M16 2l6 6" /></svg> },
        ...(gate != null ? [{ id: 'gate' as const, label: cs ? 'Vrátný' : 'Gatekeeper', icon: <IconShieldCheck width={17} height={17} /> }] : []),
      ],
    },
    {
      label: cs ? 'Tým' : 'Team',
      items: [
        { id: 'apps', label: cs ? 'Nábory' : 'Applications', icon: <IconFileText width={17} height={17} />, badge: pendingCount || undefined },
        { id: 'journal', label: cs ? 'Provozní deník' : 'Operations journal', icon: <IconBook width={17} height={17} /> },
      ],
    },
  ];
  const [title, subtitle] = HEADINGS[tab][lang];
  const initials = identity.name.trim().slice(0, 1).toUpperCase() || 'S';

  return (
    <div className="staff-console pog-dashboard" data-surface="dash">
      <aside className="staff-console-sidebar">
        <Link href="/" className="staff-console-brand" aria-label="Pogxyz">
          {bot.avatar ? <Image src={bot.avatar} alt="" width={36} height={36} unoptimized /> : <span className="staff-console-brand-fallback">P</span>}
          <span><strong>Pogxyz</strong><small>{cs ? 'VELÍN TÝMU' : 'STAFF CONSOLE'}</small></span>
        </Link>

        <div className="staff-console-identity">
          {identity.image ? <Image src={identity.image} alt="" width={40} height={40} unoptimized /> : <span className="staff-console-avatar">{initials}</span>}
          <div className="min-w-0">
            <strong>{identity.name}</strong>
            <span className="staff-role" data-role={identity.role}>{ROLE_LABEL[identity.role][lang]}</span>
          </div>
        </div>

        <nav className="staff-console-nav" aria-label={cs ? 'Sekce velínu' : 'Console sections'}>
          {groups.map((group) => (
            <div key={group.label} className="staff-console-group">
              <p>{group.label}</p>
              {group.items.map((item) => (
                <button key={item.id} type="button" onClick={() => go(item.id)} aria-current={tab === item.id ? 'page' : undefined}>
                  {tab === item.id && <motion.span layoutId={reduced ? undefined : 'staff-console-pill'} className="staff-console-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="staff-console-nav-icon" aria-hidden>{item.icon}</span>
                  <span className="staff-console-nav-label">{item.label}</span>
                  {item.badge ? <span className="staff-console-badge">{item.badge}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="staff-console-footer">
          <div className="flex items-center gap-2"><LangSwitch lang={lang} /><ThemeToggle /></div>
          <Link href="/dashboard"><IconArrowLeft width={15} height={15} aria-hidden />{cs ? 'Dashboard serverů' : 'Server dashboard'}</Link>
          <button type="button" onClick={() => signOut({ callbackUrl: '/' })}><IconLogOut width={15} height={15} aria-hidden />{cs ? 'Odhlásit se' : 'Sign out'}</button>
        </div>
      </aside>

      <div className="staff-console-main">
        <header className="staff-console-topbar">
          <div className="staff-console-crumbs"><span>POGXYZ / {cs ? 'VELÍN' : 'CONSOLE'}</span><strong>{title}</strong></div>
          <div className="staff-console-topbar-right">
            <span className="staff-live-pill" data-state={mounted ? state : 'pending'}><i aria-hidden />{mounted ? stateLabel : (cs ? 'Zjišťuji stav…' : 'Checking…')}{mounted && state === 'online' && home.status ? ` · ${home.status.ping} ms` : ''}</span>
            <button type="button" className="staff-live-toggle" aria-pressed={live} onClick={() => setLive((v) => !v)} title={cs ? 'Automatické obnovení každých 15 s' : 'Auto refresh every 15 s'}>
              <span aria-hidden data-on={live} />{live ? (cs ? 'Živě' : 'Live') : (cs ? 'Pozastaveno' : 'Paused')}
            </button>
            <a href="/" className="staff-console-site" target="_blank" rel="noopener noreferrer"><IconExternal width={14} height={14} aria-hidden />{cs ? 'Web' : 'Website'}</a>
            <LocalClock lang={lang} />
          </div>
        </header>

        <nav className="staff-console-mobile-nav" aria-label={cs ? 'Sekce velínu' : 'Console sections'}>
          {groups.flatMap((g) => g.items).map((item) => (
            <button key={item.id} type="button" onClick={() => go(item.id)} aria-current={tab === item.id ? 'page' : undefined}>
              {item.icon}{item.label}{item.badge ? <span className="staff-console-badge">{item.badge}</span> : null}
            </button>
          ))}
        </nav>

        <main className="staff-console-content staff-content">
          <div className="staff-console-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -6 }} transition={{ duration: reduced ? 0 : 0.2, ease: EASE.out }}>
              {tab === 'home' ? <StaffHome lang={lang} name={identity.name} role={identity.role} data={home} samples={samples} pendingApps={pendingCount} onNavigate={go} />
                : tab === 'ops' ? ops
                : tab === 'journal' ? journal
                : tab === 'maintenance' ? maintenance
                : tab === 'gate' ? gate
                : applications}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
