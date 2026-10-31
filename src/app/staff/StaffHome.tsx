'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BotStatus, BotError } from '@/lib/redis';
import type { StaffEvent } from '@/lib/staff-journal';
import type { Locale } from '@/lib/i18n';
import { IconCpu, IconFileText, IconBook, IconShieldCheck, IconAlert, IconCheck, IconClock, IconGlobe, IconZap, IconTerminal, IconArrowLeft } from '@/components/icons';
import { EASE } from '@/lib/motion';
import type { StaffRole, StaffTab } from './StaffShell';

export type TelemetrySample = { ts: number; ping: number; mem: number };
export type StaffHomeData = {
  status: BotStatus | null;
  errors: BotError[];
  errors24h: number;
  guildCount: number;
  blacklistCount: number;
  maintenanceActive: boolean;
  journal: StaffEvent[];
};

function greeting(lang: Locale, now: number) {
  const h = new Date(now).getHours();
  if (lang === 'cs') return h < 5 ? 'Dobrou noc' : h < 10 ? 'Dobré ráno' : h < 12 ? 'Dobré dopoledne' : h < 18 ? 'Dobré odpoledne' : 'Dobrý večer';
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function fmtUptime(s: number, cs: boolean) {
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d} ${cs ? 'd' : 'd'} ${h} h` : `${h} h ${m} min`;
}

function ago(ts: number, cs: boolean, now: number) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return cs ? `před ${s} s` : `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return cs ? `před ${m} min` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return cs ? `před ${h} h` : `${h} h ago`;
  return new Date(ts).toLocaleDateString(cs ? 'cs-CZ' : 'en-GB');
}

/** Malý čárový graf (SVG) — vyplněná plocha + poslední bod. */
function Sparkline({ values, tone, label }: { values: number[]; tone: string; label: string }) {
  const w = 240, h = 56;
  if (values.length < 2) return <div className="staff-spark-empty">{label}</div>;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 6 - ((v - min) / span) * (h - 12)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="staff-spark" preserveAspectRatio="none" role="img" aria-label={label}>
      <defs><linearGradient id={`sp-${tone}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={tone} stopOpacity=".32" /><stop offset="100%" stopColor={tone} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#sp-${tone})`} />
      <path d={line} fill="none" stroke={tone} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="3.5" fill={tone} />
    </svg>
  );
}

export function StaffHome({ lang, name, role, data, samples, pendingApps, onNavigate }: {
  lang: Locale;
  name: string;
  role: StaffRole;
  data: StaffHomeData;
  samples: TelemetrySample[];
  pendingApps: number;
  onNavigate: (tab: StaffTab) => void;
}) {
  const cs = lang === 'cs';
  const reduced = useReducedMotion();
  // Čas počítáme až v prohlížeči (jinak by se server a klient lišili v „před X s“).
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(i);
  }, [data.status?.ts]);
  if (now === null) return <div className="staff-home is-loading" aria-busy="true"><div className="staff-skeleton is-hero" /><div className="staff-health">{[0, 1, 2, 3].map((i) => <div key={i} className="staff-skeleton" />)}</div><div className="staff-home-grid"><div className="staff-skeleton is-tall" /><div className="staff-skeleton is-tall" /></div></div>;
  const s = data.status;
  const fresh = !!s && now - s.ts < 90_000;
  const state = !fresh ? 'offline' : s!.maintenance ? 'maint' : 'online';
  const pingTone = !fresh ? 'muted' : s!.ping < 150 ? 'good' : s!.ping < 400 ? 'warn' : 'bad';

  // Fronta „vyžaduje pozornost“ — seřazená podle závažnosti.
  const attention: { tone: 'bad' | 'warn' | 'info'; title: string; detail: string; tab: StaffTab; action: string }[] = [];
  if (state === 'offline') attention.push({ tone: 'bad', title: cs ? 'Bot neposílá heartbeat' : 'No heartbeat from the bot', detail: s ? (cs ? `Poslední signál ${ago(s.ts, cs, now)}. Zkontroluj hosting a restartuj.` : `Last signal ${ago(s.ts, cs, now)}. Check hosting and restart.`) : (cs ? 'Bot se zatím neozval.' : 'The bot has not reported yet.'), tab: 'ops', action: cs ? 'Otevřít provoz' : 'Open operations' });
  if (data.errors24h > 0) attention.push({ tone: data.errors24h > 10 ? 'bad' : 'warn', title: cs ? `${data.errors24h} chyb za 24 h` : `${data.errors24h} errors in 24 h`, detail: data.errors[0]?.m.slice(0, 120) ?? '', tab: 'ops', action: cs ? 'Zobrazit log' : 'View log' });
  if (pendingApps > 0) attention.push({ tone: 'info', title: cs ? `${pendingApps} ${pendingApps === 1 ? 'přihláška čeká' : pendingApps < 5 ? 'přihlášky čekají' : 'přihlášek čeká'} na posouzení` : `${pendingApps} application${pendingApps === 1 ? '' : 's'} awaiting review`, detail: cs ? 'Uchazeči čekají na odpověď týmu.' : 'Applicants are waiting for the team.', tab: 'apps', action: cs ? 'Posoudit' : 'Review' });
  if (state === 'maint') attention.push({ tone: 'warn', title: cs ? 'Bot je v režimu údržby' : 'The bot is in maintenance mode', detail: cs ? 'Příkazy odpovídají hláškou o údržbě.' : 'Commands reply with a maintenance notice.', tab: 'ops', action: cs ? 'Zapnout' : 'Turn on' });
  if (data.maintenanceActive) attention.push({ tone: 'info', title: cs ? 'Na webu svítí oznámení o údržbě' : 'A maintenance notice is live on the website', detail: cs ? 'Nezapomeň ho po dokončení ukončit.' : 'Remember to end it when done.', tab: 'maintenance', action: cs ? 'Spravovat' : 'Manage' });

  const summary = attention.length === 0
    ? (cs ? 'Všechno běží hladce. Hezkou směnu! ☕' : 'Everything is running smoothly. Have a good shift! ☕')
    : (cs ? `${attention.length} ${attention.length === 1 ? 'věc vyžaduje' : attention.length < 5 ? 'věci vyžadují' : 'věcí vyžaduje'} tvoji pozornost.` : `${attention.length} thing${attention.length === 1 ? ' needs' : 's need'} your attention.`);

  const health: { label: string; value: string; hint: string; tone: string; icon: ReactNode }[] = [
    { label: cs ? 'Stav bota' : 'Bot status', value: { online: 'Online', maint: cs ? 'Údržba' : 'Maintenance', offline: 'Offline' }[state], hint: s ? ago(s.ts, cs, now) : '—', tone: state === 'online' ? 'good' : state === 'maint' ? 'warn' : 'bad', icon: <IconCpu width={18} height={18} /> },
    { label: cs ? 'Odezva' : 'Latency', value: fresh ? `${s!.ping} ms` : '—', hint: { good: cs ? 'výborná' : 'great', warn: cs ? 'zvýšená' : 'elevated', bad: cs ? 'vysoká' : 'high', muted: '—' }[pingTone], tone: pingTone, icon: <IconZap width={18} height={18} /> },
    { label: cs ? 'Chyby 24 h' : 'Errors 24 h', value: String(data.errors24h), hint: data.errors24h ? (cs ? 'v logu' : 'in log') : (cs ? 'čisto' : 'clean'), tone: data.errors24h === 0 ? 'good' : data.errors24h > 10 ? 'bad' : 'warn', icon: <IconAlert width={18} height={18} /> },
    { label: cs ? 'Servery' : 'Servers', value: String(fresh ? s!.guilds : data.guildCount), hint: data.blacklistCount ? (cs ? `${data.blacklistCount} na blacklistu` : `${data.blacklistCount} blacklisted`) : (cs ? 'bez blokací' : 'none blocked'), tone: 'info', icon: <IconGlobe width={18} height={18} /> },
  ];

  const quick: { tab: StaffTab; title: string; text: string; icon: ReactNode }[] = [
    { tab: 'ops', title: cs ? 'Ovládání bota' : 'Bot controls', text: cs ? 'Zapnout, údržba, restart' : 'Turn on, maintenance, restart', icon: <IconCpu width={18} height={18} /> },
    { tab: 'apps', title: cs ? 'Nábory' : 'Applications', text: cs ? 'Formuláře a přihlášky' : 'Forms and submissions', icon: <IconFileText width={18} height={18} /> },
    { tab: 'maintenance', title: cs ? 'Oznámení o údržbě' : 'Maintenance notice', text: cs ? 'Banner na webu a dashboardu' : 'Banner on the site and dashboard', icon: <IconShieldCheck width={18} height={18} /> },
    { tab: 'journal', title: cs ? 'Předat směnu' : 'Hand over a shift', text: cs ? 'Zapsat poznámku do deníku' : 'Write a journal note', icon: <IconBook width={18} height={18} /> },
  ];

  const enter = (i: number) => ({ initial: { opacity: 0, y: reduced ? 0 : 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: reduced ? 0 : 0.28, delay: reduced ? 0 : 0.04 * i, ease: EASE.out } });
  const roleLabel = { head: 'Head admin', senior: 'Senior staff', staff: 'Staff' }[role];

  return (
    <div className="staff-home">
      <motion.section className="staff-hero" {...enter(0)}>
        <div className="staff-hero-glow" aria-hidden />
        <div className="min-w-0">
          <p className="staff-hero-kicker">{new Date(now).toLocaleDateString(cs ? 'cs-CZ' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · {roleLabel}</p>
          <h2>{greeting(lang, now)}, <span>{name}</span></h2>
          <p className="staff-hero-summary" data-calm={attention.length === 0}>
            {attention.length === 0 ? <IconCheck width={16} height={16} aria-hidden /> : <IconAlert width={16} height={16} aria-hidden />}
            {summary}
          </p>
        </div>
        <div className="staff-hero-meta">
          <div><small>{cs ? 'Uptime' : 'Uptime'}</small><strong>{fresh ? fmtUptime(s!.up, cs) : '—'}</strong></div>
          <div><small>{cs ? 'Příkazů' : 'Commands'}</small><strong>{fresh ? s!.cmds : '—'}</strong></div>
          <div><small>{cs ? 'Paměť' : 'Memory'}</small><strong>{fresh ? `${s!.mem} MB` : '—'}</strong></div>
        </div>
      </motion.section>

      <div className="staff-health">
        {health.map((h, i) => (
          <motion.div key={h.label} className="staff-health-tile" data-tone={h.tone} {...enter(i + 1)}>
            <span className="staff-health-icon" aria-hidden>{h.icon}</span>
            <div><small>{h.label}</small><strong>{h.value}</strong><em>{h.hint}</em></div>
          </motion.div>
        ))}
      </div>

      <div className="staff-home-grid">
        <motion.section className="pog-section staff-attention" {...enter(5)}>
          <header className="pog-section-head">
            <span className="pog-section-icon" aria-hidden><IconAlert width={18} height={18} /></span>
            <div className="pog-section-title"><h2>{cs ? 'Vyžaduje pozornost' : 'Needs attention'}{attention.length > 0 && <span className="staff-count">{attention.length}</span>}</h2><p>{cs ? 'Seřazeno od nejdůležitějšího.' : 'Most important first.'}</p></div>
          </header>
          <div className="pog-section-body">
            {attention.length === 0 ? (
              <div className="staff-all-clear"><span aria-hidden>✨</span><strong>{cs ? 'Žádné otevřené úkoly' : 'Nothing open'}</strong><p>{cs ? 'Bot běží, log je čistý a nikdo nečeká na odpověď.' : 'The bot is up, the log is clean and nobody is waiting.'}</p></div>
            ) : (
              <ul className="staff-attention-list">
                {attention.map((a) => (
                  <li key={a.title} data-tone={a.tone}>
                    <i aria-hidden />
                    <div className="min-w-0"><strong>{a.title}</strong>{a.detail && <p>{a.detail}</p>}</div>
                    <button type="button" className="btn-ghost btn-sm" onClick={() => onNavigate(a.tab)}>{a.action}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.section>

        <motion.section className="pog-section" {...enter(6)}>
          <header className="pog-section-head">
            <span className="pog-section-icon" aria-hidden><IconZap width={18} height={18} /></span>
            <div className="pog-section-title"><h2>{cs ? 'Živá telemetrie' : 'Live telemetry'}</h2><p>{cs ? 'Heartbeaty od otevření stránky (každých ~30 s).' : 'Heartbeats since you opened this page (~every 30 s).'}</p></div>
          </header>
          <div className="pog-section-body staff-telemetry">
            <div>
              <div className="staff-telemetry-head"><span>{cs ? 'Odezva' : 'Latency'}</span><strong>{fresh ? `${s!.ping} ms` : '—'}</strong></div>
              <Sparkline values={samples.map((x) => x.ping)} tone="#60a5fa" label={cs ? 'Sbírám data… nech stránku otevřenou.' : 'Collecting data… keep this page open.'} />
            </div>
            <div>
              <div className="staff-telemetry-head"><span>{cs ? 'Paměť' : 'Memory'}</span><strong>{fresh ? `${s!.mem} MB` : '—'}</strong></div>
              <Sparkline values={samples.map((x) => x.mem)} tone="#a78bfa" label={cs ? 'Sbírám data… nech stránku otevřenou.' : 'Collecting data… keep this page open.'} />
            </div>
            <p className="staff-telemetry-foot"><IconClock width={13} height={13} aria-hidden />{samples.length} {cs ? 'měření' : 'samples'}</p>
          </div>
        </motion.section>
      </div>

      <motion.section className="staff-quick" {...enter(7)} aria-label={cs ? 'Rychlé akce' : 'Quick actions'}>
        {quick.map((q) => (
          <button key={q.tab} type="button" onClick={() => onNavigate(q.tab)} className="staff-quick-card">
            <span className="staff-quick-icon" aria-hidden>{q.icon}</span>
            <span className="min-w-0"><strong>{q.title}</strong><small>{q.text}</small></span>
            <IconArrowLeft width={15} height={15} className="staff-quick-arrow" aria-hidden />
          </button>
        ))}
      </motion.section>

      <div className="staff-home-grid">
        <motion.section className="pog-section" {...enter(8)}>
          <header className="pog-section-head">
            <span className="pog-section-icon" aria-hidden><IconBook width={18} height={18} /></span>
            <div className="pog-section-title"><h2>{cs ? 'Poslední aktivita týmu' : 'Recent team activity'}</h2><p>{cs ? 'Z provozního deníku.' : 'From the operations journal.'}</p></div>
            <div className="pog-section-actions"><button type="button" className="btn-ghost btn-sm" onClick={() => onNavigate('journal')}>{cs ? 'Celý deník' : 'Full journal'}</button></div>
          </header>
          <div className="pog-section-body">
            {data.journal.length === 0
              ? <div className="pog-empty"><span>{cs ? 'Deník je zatím prázdný.' : 'The journal is empty so far.'}</span></div>
              : <ol className="staff-timeline">{data.journal.map((e) => (
                  <li key={e.id}><i aria-hidden /><div className="min-w-0"><p><strong>{e.actorName}</strong> · {e.action}</p>{e.detail && <small>{e.detail.slice(0, 140)}</small>}</div><time>{ago(e.at, cs, now)}</time></li>
                ))}</ol>}
          </div>
        </motion.section>

        <motion.section className="pog-section" {...enter(9)}>
          <header className="pog-section-head">
            <span className="pog-section-icon" aria-hidden><IconTerminal width={18} height={18} /></span>
            <div className="pog-section-title"><h2>{cs ? 'Poslední chyby' : 'Latest errors'}</h2><p>{cs ? 'Tři nejnovější záznamy z logu.' : 'The three newest log entries.'}</p></div>
            <div className="pog-section-actions"><button type="button" className="btn-ghost btn-sm" onClick={() => onNavigate('ops')}>{cs ? 'Celý log' : 'Full log'}</button></div>
          </header>
          <div className="pog-section-body">
            {data.errors.length === 0
              ? <div className="staff-all-clear is-compact"><span aria-hidden>🧹</span><strong>{cs ? 'Log je čistý' : 'The log is clean'}</strong></div>
              : <ul className="staff-errors">{data.errors.slice(0, 3).map((e, i) => (
                  <li key={`${e.t}-${i}`}><time>{new Date(e.t).toLocaleString(cs ? 'cs-CZ' : 'en-GB', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</time><code>{e.m}</code></li>
                ))}</ul>}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
