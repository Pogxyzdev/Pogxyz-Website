'use client';

import { ErrorLogTools } from './ErrorLogTools';
import { useEffect, useState, useMemo, useRef, useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { botControl, blacklistAction, setSeasonalAvailabilityAction, setEaChannelAction, type ActState } from './actions';
import type { BotStatus, BotError, BotGuild, SeasonalAvailability, SeasonalTemplateId } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { toast } from '@/components/Toaster';

import { IconClock, IconGlobe, IconZap, IconCpu, IconGift, IconTerminal } from '@/components/icons';


type BotMeta = { name: string; avatar: string | null };

const T = {
  cs: {
    online: 'ONLINE', offline: 'OFFLINE', maint: 'ÚDRŽBA',
    uptime: 'Uptime', servers: 'Serverů', ping: 'Odezva', mem: 'Paměť', cmds: 'Příkazů',
    lastBeat: 'Poslední signál', control: 'Ovládání bota',
    on: '▶️ Zapnout', off: '⏸️ Vypnout (údržba)', restart: '♻️ Restartovat',
    confirmRestart: 'Opravdu restartovat bota?', confirmOff: 'Opravdu vypnout bota (údržba)?',
    log: 'Log chyb bota', noErrors: 'Žádné chyby — čistá práce! ✨',
    bl: 'Blacklist serverů', blHint: 'Bot server okamžitě opustí a nepůjde znovu přidat.',
    blPh: 'ID serveru (17–20 číslic)', blAdd: 'Přidat', blEmpty: 'Blacklist je prázdný.',
    remove: 'Odebrat', working: 'Pracuji…', refresh: 'Data se obnovují každých 15 s.',
    serversTitle: 'Servery s botem', serversSub: 'Kde všude Pogxyz běží.', serversSearch: 'Hledat server nebo ID…',
    serversEmpty: 'Zatím žádné servery (nebo se ještě nenačetly).', serversShow: 'Zobrazit', serversHide: 'Skrýt', copyId: 'Kopírovat ID', blThis: 'Blacklist',
    botPick: 'Bot', giveaways: 'Giveawayí',
    restartNote: '♻️ Oba boti běží v jednom procesu — restart je restartuje najednou. Údržba se ale řídí zvlášť pro každého.',
    noBeat: 'Bot se ještě neozval — po nasazení nové verze a restartu se objeví do minuty.',
  },
  en: {
    online: 'ONLINE', offline: 'OFFLINE', maint: 'MAINTENANCE',
    uptime: 'Uptime', servers: 'Servers', ping: 'Ping', mem: 'Memory', cmds: 'Commands',
    lastBeat: 'Last heartbeat', control: 'Bot controls',
    on: '▶️ Turn on', off: '⏸️ Turn off (maintenance)', restart: '♻️ Restart',
    confirmRestart: 'Really restart the bot?', confirmOff: 'Really turn the bot off (maintenance)?',
    log: 'Bot error log', noErrors: 'No errors — clean work! ✨',
    bl: 'Server blacklist', blHint: 'The bot leaves the server immediately and cannot be re-added.',
    blPh: 'Server ID (17–20 digits)', blAdd: 'Add', blEmpty: 'Blacklist is empty.',
    remove: 'Remove', working: 'Working…', refresh: 'Data refreshes every 15 s.',
    serversTitle: 'Servers with the bot', serversSub: 'Everywhere Pogxyz is running.', serversSearch: 'Search server or ID…',
    serversEmpty: 'No servers yet (or not loaded yet).', serversShow: 'Show', serversHide: 'Hide', copyId: 'Copy ID', blThis: 'Blacklist',
    botPick: 'Bot', giveaways: 'Giveaways',
    restartNote: '♻️ Both bots share one process — restart restarts them together. Maintenance is controlled per bot.',
    noBeat: 'No heartbeat from this bot yet — it appears within a minute after deploying the new version and restarting.',
  },
} as const;

function fmtUp(s: number, lang: Locale) {
  const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60);
  return `${d ? d + (lang === 'cs' ? ' d ' : 'd ') : ''}${h} h ${m} min`;
}

function Btn({ cmd, label, confirmMsg }: { cmd: string; label: string; confirmMsg?: string }) {
  const { pending } = useFormStatus();
  const danger = cmd !== 'on';
  return (
    <button
      type="submit"
      name="cmd"
      value={cmd}
      disabled={pending}
      onClick={(e) => { if (confirmMsg && !window.confirm(confirmMsg)) e.preventDefault(); }}
      className={`btn ${danger ? 'border border-white/10 bg-white/5 text-slate-200 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200' : 'btn-primary'} disabled:opacity-50`}
    >
      {label}
    </button>
  );
}

function BotFace({ meta, fallback, size = 24 }: { meta: BotMeta; fallback: string; size?: number }) {
  if (meta.avatar) {
    return <Image src={meta.avatar} alt={meta.name} width={size} height={size} className="shrink-0 rounded-lg" style={{ width: size, height: size }} unoptimized />;
  }
  return (
    <span className="grid shrink-0 place-items-center rounded-lg bg-gradient-to-br from-fuchsia-500 to-brand-600 text-xs" style={{ width: size, height: size }} aria-hidden>
      {fallback}
    </span>
  );
}

// Dropdown přepínač mezi boty (PogXyz / Pogxyz)
function ServersSection({ lang, guilds, botName }: { lang: Locale; guilds: BotGuild[]; botName: string }) {
  const t = T[lang];
  const [open, setOpen] = useState(true);
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return guilds;
    return guilds.filter((g) => (g.name ?? '').toLowerCase().includes(query) || g.id.includes(query));
  }, [q, guilds]);
  const iconOf = (g: BotGuild) => (g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=64` : 'https://cdn.discordapp.com/embed/avatars/0.png');

  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            {t.serversTitle}
            <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-xs text-brand-200 ring-1 ring-brand-400/20">{guilds.length}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{lang === 'cs' ? `Kde všude ${botName} běží.` : `Everywhere ${botName} is running.`}</p>
        </div>
        <button onClick={() => setOpen((v) => !v)} className="btn-ghost !px-3 !py-1.5 text-sm">{open ? t.serversHide : t.serversShow}</button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.serversSearch} className="mt-4 w-full rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25 sm:max-w-sm" />
            {filtered.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">{t.serversEmpty}</p>
            ) : (
              <div className="mt-4 grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">
                {filtered.map((g, i) => (
                  <motion.div key={g.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.015, 0.4) }} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                    <Image src={iconOf(g)} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg" unoptimized />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">{g.name ?? '—'}</div>
                      <code className="font-mono text-[11px] text-slate-500">{g.id}</code>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

// Globální vypínač šablon event creatoru (Vánoce / Velikonoce / Halloween).
// Vypnutá šablona zmizí serverům z nabídky a její eventy se pozastaví.
const SEASONAL_TPLS: { key: SeasonalTemplateId; emoji: string; cs: string; en: string; season: { cs: string; en: string } }[] = [
  { key: 'xmas', emoji: '🎄', cs: 'Vánoční', en: 'Christmas', season: { cs: 'prosinec', en: 'December' } },
  { key: 'easter', emoji: '🐰', cs: 'Velikonoční', en: 'Easter', season: { cs: 'jaro', en: 'spring' } },
  { key: 'halloween', emoji: '🎃', cs: 'Halloweenská', en: 'Halloween', season: { cs: 'říjen', en: 'October' } },
];

function SeasonalTemplatesSection({ lang, initial }: { lang: Locale; initial: SeasonalAvailability }) {
  const [avail, setAvail] = useState<SeasonalAvailability>(initial);
  const [pending, startTransition] = useTransition();

  const toggleTpl = (key: SeasonalTemplateId) => {
    const prev = avail;
    const next = { ...avail, [key]: !avail[key] };
    setAvail(next);
    startTransition(async () => {
      const r = await setSeasonalAvailabilityAction(next);
      if (r.ok) toast.success(r.message);
      else {
        toast.error(r.message);
        setAvail(prev); // vrátíme optimistickou změnu
      }
    });
  };

  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="card">
      <h2 className="text-lg font-semibold text-white">{lang === 'cs' ? 'Šablony sezónních eventů' : 'Seasonal event templates'}</h2>
      <p className="mt-1 text-xs text-slate-500">
        {lang === 'cs'
          ? 'Globálně řídí, které šablony si servery můžou vybrat v event creatoru (Pogxyz). Vypnutá šablona zmizí z nabídky a její běžící eventy se pozastaví — nastavení serverů zůstane zachované.'
          : 'Globally controls which templates servers can pick in the event creator (Pogxyz). A disabled template disappears from the gallery and its running events pause — server settings are kept.'}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {SEASONAL_TPLS.map((tpl) => {
          const on = avail[tpl.key];
          return (
            <button
              key={tpl.key}
              type="button"
              onClick={() => toggleTpl(tpl.key)}
              disabled={pending}
              aria-pressed={on}
              className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-4 text-left transition-colors disabled:opacity-60 ${
                on ? 'border-emerald-400/30 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between">
                <motion.span className={`text-3xl ${on ? '' : 'opacity-40 grayscale'}`} animate={{ rotate: on ? 0 : -8, scale: on ? 1 : 0.9 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} aria-hidden>
                  {tpl.emoji}
                </motion.span>
                <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-white/15'}`} aria-hidden>
                  <motion.span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow" animate={{ x: on ? 20 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
                </span>
              </div>
              <div className="mt-2.5 text-sm font-semibold text-white">{lang === 'cs' ? tpl.cs : tpl.en}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {on
                  ? lang === 'cs' ? '🟢 Dostupná serverům' : '🟢 Available to servers'
                  : lang === 'cs' ? `🔒 Vypnutá (sezóna: ${tpl.season.cs})` : `🔒 Disabled (season: ${tpl.season.en})`}
              </div>
            </button>
          );
        })}
      </div>
    </motion.section>
  );
}

// Kanál, ze kterého bot zrcadlí oznámení do Early Access Hubu na webu.
function EaChannelSection({ lang, initial }: { lang: Locale; initial: string | null }) {
  const [value, setValue] = useState(initial ?? '');
  const [pending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const r = await setEaChannelAction(value.trim());
      r.ok ? toast.success(r.message) : toast.error(r.message);
    });
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="card">
      <h2 className="text-lg font-semibold text-white">{lang === 'cs' ? 'Early Access oznámení' : 'Early Access announcements'}</h2>
      <p className="mt-1 text-xs text-slate-500">
        {lang === 'cs'
          ? 'ID kanálu na support serveru — zprávy z něj se objeví v Early Access Hubu na webu do pár minut (i s obrázky). Prázdné = vypnuto.'
          : 'Channel ID on the support server — its messages appear in the web Early Access Hub within minutes (images included). Empty = off.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          pattern="\d{17,20}"
          placeholder={lang === 'cs' ? 'ID kanálu (17–20 číslic)' : 'Channel ID (17–20 digits)'}
          className="w-64 rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 font-mono text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25"
        />
        <button onClick={save} disabled={pending} className="btn-primary !px-4 !py-2 text-sm disabled:opacity-60">
          {pending ? '…' : lang === 'cs' ? '💾 Uložit' : '💾 Save'}
        </button>
      </div>
    </motion.section>
  );
}

export function StaffPanel({
  canClearErrors, lang, status, errors, blacklist, botGuilds, mainBot, seasonalAvailability, eaChannelId,
}: {
  canClearErrors: boolean;
  lang: Locale;
  status: BotStatus | null;
  errors: BotError[];
  blacklist: { id: string; name: string | null }[];
  botGuilds: BotGuild[];
  mainBot: BotMeta;
  seasonalAvailability: SeasonalAvailability;
  eaChannelId: string | null;
}) {
  const t = T[lang];
  const router = useRouter();
  const sel = 'main';
  const [view, setView] = useState('overview');
  const [errorSearch,setErrorSearch]=useState('');
  const [recentOnly,setRecentOnly]=useState(false);
  const [autoRefresh,setAutoRefresh]=useState(true);
  const [ctlState, ctlAction] = useActionState<ActState, FormData>(botControl, null);
  const [blState, blAction] = useActionState<ActState, FormData>(blacklistAction, null);

  // Auto-refresh každých 15 s
  useEffect(() => {
    if(!autoRefresh)return;
    const i = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(i);
  }, [router,autoRefresh]);

  // Toast při výsledku ovládání bota / blacklistu
  useEffect(() => {
    if (ctlState) ctlState.ok ? toast.success(ctlState.message) : toast.error(ctlState.message);
  }, [ctlState]);
  useEffect(() => {
    if (blState) blState.ok ? toast.success(blState.message) : toast.error(blState.message);
  }, [blState]);

  const cur = status;
  const curErrors = errors;
  const curMeta = mainBot;
  const filteredErrors=curErrors.filter(e=>(!recentOnly||Date.now()-Date.parse(e.t)<86400000)&&(e.m+' '+e.t).toLowerCase().includes(errorSearch.toLowerCase()));

  const fresh = cur && Date.now() - cur.ts < 90_000;
  const state = !fresh ? 'offline' : cur!.maintenance ? 'maint' : 'online';
  const stateStyles = {
    online: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/40',
    maint: 'bg-amber-400/15 text-amber-300 ring-amber-400/40',
    offline: 'bg-red-400/15 text-red-300 ring-red-400/40',
  }[state];
  const dot = { online: 'bg-emerald-400', maint: 'bg-amber-400', offline: 'bg-red-400' }[state];

  const cards = [
    { icon: <IconClock width={22} height={22}/>, label: t.uptime, value: fresh ? fmtUp(cur!.up, lang) : '—', accent: 'from-emerald-500/30' },
    { icon: <IconGlobe width={22} height={22}/>, label: t.servers, value: fresh ? String(cur!.guilds) : '—', accent: 'from-sky-500/30' },
    { icon: <IconZap width={22} height={22}/>, label: t.ping, value: fresh ? `${cur!.ping} ms` : '—', accent: 'from-violet-500/30' },
    { icon: <IconCpu width={22} height={22}/>, label: t.mem, value: fresh ? `${cur!.mem} MB` : '—', accent: 'from-amber-500/30' },
    { icon: <IconTerminal width={22} height={22}/>, label: t.cmds, value: fresh ? String(cur!.cmds) : '—', accent: 'from-fuchsia-500/30' },
  ];

  return (
    <div className="staff-operations space-y-6">
      {/* Přepínač bota + stav */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 font-semibold text-white"><BotFace meta={mainBot} fallback="🛡️" size={16}/>{mainBot.name}<span className="text-sm font-normal text-slate-400">{lang==='cs'?'Moderace · Eventy · Giveawaye':'Moderation · Events · Giveaways'}</span></div>
        <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ring-1 ${stateStyles}`}>
          <motion.span animate={{ opacity: [1, 0.35, 1] }} transition={{ duration: 2, repeat: Infinity }} className={`h-2 w-2 rounded-full ${dot}`} />
          {t[state]}
        </span>
        {cur ? (
          <span className="text-xs text-slate-500">{t.lastBeat}: {new Date(cur.ts).toLocaleTimeString(lang === 'cs' ? 'cs-CZ' : 'en-GB')} · {t.refresh}</span>
        ) : (
          <span className="text-xs text-slate-500">{t.noBeat}</span>
        )}
      </motion.div>

      <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn-ghost" onClick={()=>router.refresh()}>{lang==='cs'?'Obnovit přehled':'Refresh overview'}</button><label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/>{lang==='cs'?'Automatické obnovení':'Auto refresh'}</label></div>
      <nav className="staff-operation-tabs" aria-label={lang === 'cs' ? 'Sekce provozu' : 'Operations sections'}>{[
        ['overview', lang === 'cs' ? 'Přehled a ovládání' : 'Overview & controls'],
        ['servers', lang === 'cs' ? 'Servery' : 'Servers'],
        ['errors', lang === 'cs' ? 'Chyby' : 'Errors'],
        ['security', lang === 'cs' ? 'Blacklist' : 'Blacklist'],
        ['settings', lang === 'cs' ? 'Globální nastavení' : 'Global settings'],
      ].map(([id, label]) => <button key={id} type="button" onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}>{label}{id === 'errors' && curErrors.length > 0 && <span>{curErrors.length}</span>}</button>)}</nav>
      {/* Statistiky vybraného bota */}
      <div hidden={view !== 'overview'} className="staff-statistics grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {cards.map((c, i) => (
          <motion.div key={`${sel}-${c.label}`} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} whileHover={{ y: -4, scale: 1.02 }} className="card">
            <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${c.accent} to-transparent text-2xl ring-1 ring-white/10`}>{c.icon}</div>
            <div className="mt-3 truncate text-2xl font-extrabold text-white">{c.value}</div>
            <div className="mt-1 text-xs uppercase tracking-wider text-slate-400">{c.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Servery s vybraným botem */}
      <div hidden={view !== 'servers'}><ServersSection key={sel} lang={lang} guilds={botGuilds} botName={curMeta.name} /></div>

      {/* Ovládání vybraného bota */}
      <motion.section hidden={view !== 'overview'} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card staff-controls">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold text-white">
          {t.control}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/15 px-2.5 py-0.5 text-xs font-medium text-brand-200 ring-1 ring-brand-400/20">
            <BotFace meta={curMeta} fallback={'🛡️'} size={16} />
            {curMeta.name}
          </span>
        </h2>
        <form action={ctlAction} className="mt-4 flex flex-wrap gap-3">
          <input type="hidden" name="bot" value={sel} />
          <Btn cmd="on" label={t.on} />
          <Btn cmd="off" label={t.off} confirmMsg={t.confirmOff} />
          <Btn cmd="restart" label={t.restart} confirmMsg={t.confirmRestart} />
        </form>
        <p className="mt-3 text-xs text-slate-500">{t.restartNote}</p>
        <AnimatePresence>
          {ctlState && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`mt-3 text-sm ${ctlState.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {ctlState.message}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Early Access oznamovací kanál */}
      <div hidden={view !== 'settings'}><EaChannelSection lang={lang} initial={eaChannelId} /></div>

      {/* Šablony sezónních eventů (globální, Pogxyz) */}
      <div hidden={view !== 'settings'}><SeasonalTemplatesSection lang={lang} initial={seasonalAvailability} /></div>

      {/* Blacklist */}
      <motion.section hidden={view !== 'security'} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card">
        <h2 className="text-lg font-semibold text-white">{t.bl}</h2>
        <p className="mt-1 text-xs text-slate-500">{t.blHint}</p>
        <form action={blAction} className="mt-4 flex flex-wrap gap-3">
          <input type="hidden" name="op" value="add" />
          <input
            name="id"
            required
            pattern="\d{17,20}"
            placeholder={t.blPh}
            className="w-64 rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 font-mono text-sm text-slate-200 outline-none transition-colors focus:border-red-400/60 focus:ring-2 focus:ring-red-400/25"
          />
          <button type="submit" className="btn border border-red-400/30 bg-red-500/15 text-red-200 hover:bg-red-500/25">⛔ {t.blAdd}</button>
        </form>
        <AnimatePresence>
          {blState && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`mt-3 text-sm ${blState.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {blState.message}
            </motion.p>
          )}
        </AnimatePresence>

        <ul className="mt-5 space-y-2">
          {blacklist.length === 0 && <li className="text-sm text-slate-500">{t.blEmpty}</li>}
          <AnimatePresence>
            {blacklist.map((b) => (
              <motion.li
                key={b.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5"
              >
                <span className="min-w-0 truncate text-sm text-slate-300">
                  <code className="font-mono text-red-300">{b.id}</code>
                  {b.name && <span className="ml-2 text-slate-500">({b.name})</span>}
                </span>
                <form action={blAction}>
                  <input type="hidden" name="op" value="remove" />
                  <input type="hidden" name="id" value={b.id} />
                  <button type="submit" className="rounded-lg px-2.5 py-1 text-xs text-slate-400 transition-colors hover:bg-white/10 hover:text-white">
                    ✕ {t.remove}
                  </button>
                </form>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </motion.section>

      {/* Log chyb vybraného bota */}
      <motion.section hidden={view !== 'errors'} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="card">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold text-white">
          {t.log}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/15 px-2.5 py-0.5 text-xs font-medium text-brand-200 ring-1 ring-brand-400/20">
            <BotFace meta={curMeta} fallback={'🛡️'} size={16} />
            {curMeta.name}
          </span>
        </h2>
        <ErrorLogTools key={sel} bot={sel} canClear={canClearErrors} lang={lang}/><input className="input-base w-full" aria-label={lang==='cs'?'Hledat v chybách':'Search errors'} placeholder={lang==='cs'?'Hledat zprávu nebo datum…':'Search message or date…'} value={errorSearch} onChange={e=>setErrorSearch(e.target.value)}/>
        <div className="mt-3 flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={recentOnly} onChange={e=>setRecentOnly(e.target.checked)}/>{lang==='cs'?'Posledních 24 hodin':'Last 24 hours'}</label><button type="button" className="btn-ghost" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({exportedAt:new Date().toISOString(),status,errors:filteredErrors},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='pogxyz-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>{lang==='cs'?'Stáhnout diagnostiku':'Download diagnostics'}</button><span className="text-sm text-slate-400">{filteredErrors.length} / {curErrors.length}</span></div>
        {curErrors.length === 0 ? (
          <p className="mt-4 text-sm text-emerald-400/80">{t.noErrors}</p>
        ) : (
          <div className="mt-4 max-h-96 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-ink-950/80 p-4 font-mono text-sm leading-relaxed">
            {!filteredErrors.length&&<p>{lang==='cs'?'Žádná odpovídající chyba.':'No matching errors.'}</p>}
            {filteredErrors.map((e, i) => (
              <motion.div key={`${e.t}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.02 * i }} className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                <span className="shrink-0 text-slate-400">{new Date(e.t).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}</span>
                <span className="break-all text-red-300/90">{e.m}</span>
              </motion.div>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
}
