'use client';

// Správa příkazů: per-server vypnutí příkazu + blacklist / whitelist rolí.
// Whitelist = příkaz smí používat JEN vybrané role (a admini),
// blacklist = vybrané role ho používat nesmí. Admini mají u rolí vždy bypass.

import { useMemo, useState, useTransition } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { Toggle, ChipMultiSelect, SaveBar } from './FeatureControls';
import { saveCommands } from './mod-actions';
import { EASE } from '@/lib/motion';
import { IconClock, IconSearch, IconShieldCheck, IconUsers } from '@/components/icons';
import type { CommandOverride, CommandsConfig } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

type Cmd = { name: string; description: string };
type Role = { id: string; name: string };
type View = 'all' | 'enabled' | 'disabled' | 'restricted';

const HIGHLIGHTS = [
  { name: 'remind', icon: IconClock, cs: 'Osobní připomínky', en: 'Personal reminders', csDetail: 'Připomínka zůstane uložená i po restartu bota.', enDetail: 'Reminders stay available after a bot restart.' },
  { name: 'afk', icon: IconUsers, cs: 'Stav nepřítomnosti', en: 'Away status', csDetail: 'Členové uvidí, že je uživatel pryč, když ho zmíní.', enDetail: 'Members see when someone is away after mentioning them.' },
  { name: 'diagnose', icon: IconShieldCheck, cs: 'Kontrola nastavení', en: 'Setup check', csDetail: 'Správcům ukáže oprávnění, role a chybějící nastavení.', enDetail: 'Admins can check permissions, roles and missing setup.' },
] as const;

const T = {
  cs: {
    title: '⌨️ Správa příkazů',
    sub: 'Zapni/vypni jednotlivé příkazy a urči, kdo je smí používat. Whitelist = jen vybrané role, blacklist = vybrané role nesmí. Administrátoři serveru mají u rolí vždy výjimku; vypnutý příkaz neplatí pro nikoho.',
    search: 'Hledat příkaz…',
    highlights: 'Užitečné nástroje',
    highlightsSub: 'Vyber příkaz a nastav jeho dostupnost a povolené role.',
    openSettings: 'Otevřít nastavení',
    viewAll: 'Všechny',
    viewEnabled: 'Zapnuté',
    viewDisabled: 'Vypnuté',
    viewRestricted: 'S omezením',
    all: 'Všichni',
    blacklist: 'Blacklist rolí',
    whitelist: 'Whitelist rolí',
    rolesBlack: 'Tyto role příkaz NESMÍ používat:',
    rolesWhite: 'Příkaz smí používat JEN tyto role (+ admini):',
    noRoles: 'Žádné role na serveru.',
    off: 'VYPNUTO',
    restricted: 'omezeno',
    counter: (on: number, total: number) => `${on}/${total} zapnuto`,
    empty: 'Žádný příkaz neodpovídá hledání.',
    save: '💾 Uložit příkazy',
    saving: 'Ukládám…',
  },
  en: {
    title: '⌨️ Command manager',
    sub: 'Toggle individual commands and control who can use them. Whitelist = only selected roles, blacklist = selected roles cannot. Server administrators always bypass role rules; a disabled command is off for everyone.',
    search: 'Search commands…',
    highlights: 'Useful tools',
    highlightsSub: 'Choose a command to configure availability and allowed roles.',
    openSettings: 'Open settings',
    viewAll: 'All',
    viewEnabled: 'Enabled',
    viewDisabled: 'Disabled',
    viewRestricted: 'Restricted',
    all: 'Everyone',
    blacklist: 'Role blacklist',
    whitelist: 'Role whitelist',
    rolesBlack: 'These roles CANNOT use the command:',
    rolesWhite: 'ONLY these roles (+ admins) can use the command:',
    noRoles: 'No roles on the server.',
    off: 'DISABLED',
    restricted: 'restricted',
    counter: (on: number, total: number) => `${on}/${total} enabled`,
    empty: 'No command matches your search.',
    save: '💾 Save commands',
    saving: 'Saving…',
  },
} as const;

const DEFAULT_OVERRIDE: CommandOverride = { enabled: true, mode: 'none', roles: [] };

export function CommandManager({
  guildId,
  commands,
  initial,
  roles,
  lang,
}: {
  guildId: string;
  commands: Cmd[];
  initial: CommandsConfig | undefined;
  roles: Role[];
  lang: Locale;
}) {
  const t = T[lang];
  const [cfg, setCfg] = useState<CommandsConfig>(() => {
    const out: CommandsConfig = {};
    for (const c of commands) out[c.name] = { ...DEFAULT_OVERRIDE, ...(initial?.[c.name] ?? {}) };
    return out;
  });
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  // auto-animate: plynulé objevování/mizení řádků při filtrování hledáním
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });

  const patch = (name: string, p: Partial<CommandOverride>) =>
    setCfg((c) => ({ ...c, [name]: { ...(c[name] ?? DEFAULT_OVERRIDE), ...p } }));

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return commands.filter((c) => {
      const cc = cfg[c.name] ?? DEFAULT_OVERRIDE;
      const matchesQuery = !query || c.name.toLowerCase().includes(query) || c.description.toLowerCase().includes(query);
      const matchesView = view === 'all'
        || (view === 'enabled' && cc.enabled)
        || (view === 'disabled' && !cc.enabled)
        || (view === 'restricted' && cc.enabled && cc.mode !== 'none' && cc.roles.length > 0);
      return matchesQuery && matchesView;
    });
  }, [q, view, commands, cfg]);

  const enabledCount = commands.filter((c) => cfg[c.name]?.enabled !== false).length;
  const restrictedCount = commands.filter((c) => {
    const cc = cfg[c.name] ?? DEFAULT_OVERRIDE;
    return cc.enabled && cc.mode !== 'none' && cc.roles.length > 0;
  }).length;
  const highlights = HIGHLIGHTS.filter((item) => commands.some((c) => c.name === item.name));
  const roleOptions = roles.map((r) => ({ id: r.id, name: `@${r.name}` }));

  const openCommand = (name: string) => {
    setQ(name);
    setView('all');
    setOpen(name);
    requestAnimationFrame(() => document.getElementById('command-settings')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const save = () =>
    startTransition(async () => {
      setStatus(await saveCommands(guildId, cfg));
    });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-white">{t.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">{t.sub}</p>
      </div>

      {highlights.length > 0 && (
        <section className="rounded-2xl border border-brand-400/25 bg-gradient-to-br from-brand-500/10 via-white/[0.03] to-sky-500/[0.04] p-4 sm:p-5">
          <h3 className="text-base font-semibold text-white">{t.highlights}</h3>
          <p className="mt-1 text-sm text-slate-300">{t.highlightsSub}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              const enabled = cfg[item.name]?.enabled !== false;
              return <button key={item.name} type="button" onClick={() => openCommand(item.name)} className="group rounded-xl border border-white/10 bg-ink-900/60 p-3 text-left transition-colors hover:border-brand-400/50 hover:bg-brand-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300">
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-white"><Icon width={17} height={17} className="text-brand-300" />{item[lang]}</span>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${enabled ? 'bg-emerald-400' : 'bg-slate-500'}`} aria-hidden="true" />
                </span>
                <span className="mt-1 block font-mono text-xs text-brand-200">/{item.name}</span>
                <span className="mt-2 block text-xs leading-relaxed text-slate-300">{lang === 'cs' ? item.csDetail : item.enDetail}</span>
                <span className="mt-3 block text-xs font-medium text-brand-200 group-hover:text-white">{t.openSettings} →</span>
              </button>;
            })}
          </div>
        </section>
      )}
      {commands.some(c => ['rps','guess','quiz'].includes(c.name)) && <section className="rounded-2xl border border-brand-400/20 bg-brand-500/5 p-4 sm:p-5"><h3 className="text-base font-semibold text-white">{lang === 'cs' ? 'Minihry s Pogxyz' : 'Minigames with Pogxyz'}</h3><p className="mt-1 text-sm leading-relaxed text-slate-300">{lang === 'cs' ? 'Tři krátké hry s tlačítky. Hraje autor příkazu, limit je 90 sekund. Jazyk odpovědí se řídí nastavením bota.' : 'Three quick button games. The command author plays, with a 90-second limit. Replies follow the bot language setting.'}</p><div className="mt-3 grid gap-2 sm:grid-cols-3">{([{name:'rps',cs:'Kámen, papír, nůžky · 3 kola',en:'Rock, paper, scissors · 3 rounds'},{name:'guess',cs:'Číslo 1–10 · 3 pokusy',en:'Number 1–10 · 3 guesses'},{name:'quiz',cs:'Vědomostní kvíz · 3 otázky',en:'Knowledge quiz · 3 questions'}]).filter(game=>commands.some(c=>c.name===game.name)).map(game=><button key={game.name} type="button" onClick={()=>openCommand(game.name)} className="rounded-xl border border-white/10 bg-white/5 p-3 text-left transition-colors hover:border-brand-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"><code className="text-brand-200">/{game.name}</code><span className="mt-1 block text-sm text-slate-300">{lang==='cs'?game.cs:game.en}</span><span className="mt-2 block text-xs text-slate-400">{t.openSettings} →</span></button>)}</div></section>}
      <div id="command-settings" className="scroll-mt-24 space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 sm:max-w-sm">
            <span className="sr-only">{t.search}</span>
            <IconSearch width={16} height={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="input-base w-full !pl-10" />
          </label>
          <span className="rounded-full bg-brand-500/15 px-3 py-1 text-xs font-semibold text-brand-200 ring-1 ring-brand-400/20">{t.counter(enabledCount, commands.length)}</span>
        </div>
        <div className="flex flex-wrap gap-2" aria-label={lang === 'cs' ? 'Filtrovat příkazy' : 'Filter commands'}>
          {([['all', t.viewAll, commands.length], ['enabled', t.viewEnabled, enabledCount], ['disabled', t.viewDisabled, commands.length - enabledCount], ['restricted', t.viewRestricted, restrictedCount]] as const).map(([key, label, count]) => <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key} className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${view === key ? 'border-brand-400/50 bg-brand-500/20 text-white' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'}`}>{label} <span className="ml-1 tabular-nums opacity-70">{count}</span></button>)}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 px-5 py-8 text-center text-sm text-slate-500">{t.empty}</p>
      ) : (
        <div className="space-y-2" ref={listRef}>
          {filtered.map((c) => {
            const cc = cfg[c.name] ?? DEFAULT_OVERRIDE;
            const restricted = cc.mode !== 'none' && cc.roles.length > 0;
            const isOpen = open === c.name;
            return (
              <div key={c.name} className={`rounded-2xl border transition-colors ${cc.enabled ? 'border-white/10 bg-white/[0.03]' : 'border-red-400/15 bg-red-500/[0.04]'}`}>
                <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <button type="button" onClick={() => setOpen(isOpen ? null : c.name)} aria-expanded={isOpen} className="relative flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-1 pr-5 text-left sm:flex-row sm:items-center sm:gap-3 sm:pr-0">
                    <code className={`shrink-0 rounded-lg px-2 py-1 font-mono text-sm font-semibold ring-1 ${cc.enabled ? 'bg-brand-500/15 text-brand-200 ring-brand-400/20' : 'bg-white/5 text-slate-500 ring-white/10 line-through'}`}>
                      /{c.name}
                    </code>
                    <span className="min-w-0 text-sm leading-snug text-slate-300 sm:truncate sm:text-xs sm:text-slate-400">{c.description}</span>
                    <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="absolute right-0 top-0 text-slate-400 sm:static sm:ml-auto" aria-hidden>▾</motion.span>
                  </button>
                  {!cc.enabled && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300 ring-1 ring-red-400/25">{t.off}</span>}
                  {cc.enabled && restricted && (
                    <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-400/25">
                      {cc.mode === 'whitelist' ? '🔐' : '⛔'} {t.restricted}
                    </span>
                  )}
                  <Toggle on={cc.enabled} onChange={(v) => patch(c.name, { enabled: v })} />
                </div>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: EASE.out }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-3 border-t border-white/10 px-4 py-4">
                        <div className="grid max-w-md grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                          {(['none', 'blacklist', 'whitelist'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => patch(c.name, { mode: m })}
                              className={`relative cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${cc.mode === m ? 'text-white' : 'text-slate-500 hover:text-white'}`}
                            >
                              {cc.mode === m && (
                                <motion.span layoutId={`cmd-mode-${c.name}`} className="absolute inset-0 rounded-lg bg-brand-500/25 ring-1 ring-brand-400/40" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />
                              )}
                              <span className="relative">{m === 'none' ? t.all : m === 'blacklist' ? t.blacklist : t.whitelist}</span>
                            </button>
                          ))}
                        </div>
                        {cc.mode !== 'none' && (
                          <div>
                            <p className="mb-2 text-xs text-slate-500">{cc.mode === 'blacklist' ? t.rolesBlack : t.rolesWhite}</p>
                            <ChipMultiSelect options={roleOptions} selected={cc.roles} onChange={(v) => patch(c.name, { roles: v })} empty={t.noRoles} />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      <SaveBar onDiscard={value=>{setCfg(value);setStatus(null);}} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
