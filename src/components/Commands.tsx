'use client';

import {commandDescription} from '@/lib/command-descriptions';
import { useState, type ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Reveal } from './Reveal';
import { Eyebrow } from './Eyebrow';
import { DICT, type Locale } from '@/lib/i18n';
import { IconShield, IconTicket, IconSliders, IconTerminal, IconSparkles, IconChevronDown } from './icons';

type Cmd = { name: string; description: string };
type CatId = 'mod' | 'ticket' | 'config' | 'fun' | 'utility' | 'other';

// Zařazení příkazů do kategorií (Discord API kategorie nevrací).
const CATEGORY: Record<string, CatId> = {
  ban: 'mod', kick: 'mod', unban: 'mod', mute: 'mod', unmute: 'mod',
  warn: 'mod', warnings: 'mod', clearwarns: 'mod', clear: 'mod',
  slowmode: 'mod', lock: 'mod', unlock: 'mod',
  'ticketinfo': 'ticket', 'ticketrename': 'ticket', 'ticket-panel': 'ticket', 'ticket-setup': 'ticket', openticket: 'ticket', closeticket: 'ticket',
  verify: 'utility', 'verify-panel': 'config', loa: 'config', config: 'config', embed: 'config', 'role-menu': 'config', 'info-menu': 'config', say: 'config',
  remind: 'utility', afk: 'utility', diagnose: 'utility',
  rps: 'fun', guess: 'fun', quiz: 'fun', coinflip: 'fun', roll: 'fun', '8ball': 'fun', vtip: 'fun', anketa: 'fun',
  ping: 'utility', help: 'utility', userinfo: 'utility', serverinfo: 'utility',
  avatar: 'utility', botinfo: 'utility', invite: 'utility',
};
const ORDER: CatId[] = ['mod', 'ticket', 'config', 'fun', 'utility', 'other'];

const CAT_META: Record<CatId, { cs: string; en: string; icon: ReactNode; tile: string; chip: string }> = {
  mod: { cs: 'Moderace', en: 'Moderation', icon: <IconShield width={17} height={17} />, tile: 'bg-rose-500/15 text-rose-300 ring-rose-400/25', chip: 'bg-rose-500/15 text-rose-200 ring-rose-400/20' },
  ticket: { cs: 'Tickety', en: 'Tickets', icon: <IconTicket width={17} height={17} />, tile: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25', chip: 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/20' },
  config: { cs: 'Konfigurace', en: 'Configuration', icon: <IconSliders width={17} height={17} />, tile: 'bg-sky-500/15 text-sky-300 ring-sky-400/25', chip: 'bg-sky-500/15 text-sky-200 ring-sky-400/20' },
  fun: { cs: 'Zábava', en: 'Fun', icon: <IconSparkles width={17} height={17} />, tile: 'bg-accent-400/15 text-accent-300 ring-accent-400/25', chip: 'bg-accent-400/15 text-accent-200 ring-accent-400/20' },
  utility: { cs: 'Utility', en: 'Utility', icon: <IconTerminal width={17} height={17} />, tile: 'bg-brand-500/15 text-brand-300 ring-brand-400/25', chip: 'bg-brand-500/15 text-brand-200 ring-brand-400/20' },
  other: { cs: 'Ostatní', en: 'Other', icon: <IconSparkles width={17} height={17} />, tile: 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-400/25', chip: 'bg-fuchsia-500/15 text-fuchsia-200 ring-fuchsia-400/20' },
};

// Záloha, když bot token není nastaven / API nic nevrátí.
const FALLBACK: Cmd[] = [
  { name: 'ban', description: 'Zabanuje uživatele (jen admin)' },
  { name: 'kick', description: 'Vykopne uživatele (jen admin)' },
  { name: 'mute', description: 'Dočasně umlčí uživatele' },
  { name: 'warn', description: 'Udělí varování' },
  { name: 'clear', description: 'Hromadně smaže zprávy' },
  { name: 'ticket-setup', description: 'Nastaví ticket systém' },
  { name: 'openticket', description: 'Otevře nový ticket' },
  { name: 'closeticket', description: 'Uzavře ticket' },
  { name: 'config', description: 'Konfigurace bota na serveru' },
  { name: 'embed', description: 'Vytvoří vlastní embed (formulář)' },
  { name: 'role-menu', description: 'Dropdown výběr rolí' },
  { name: 'coinflip', description: 'Hodí mincí' },
  { name: '8ball', description: 'Kouzelná koule odpoví' },
  { name: 'help', description: 'Seznam příkazů' },
  { name: 'userinfo', description: 'Informace o uživateli' },
  { name: 'serverinfo', description: 'Informace o serveru' },
  { name: 'avatar', description: 'Zobrazí avatar' },
  { name: 'ping', description: 'Odezva bota' },
  { name: 'remind', description: 'Připomínky, které zůstanou uložené i po restartu' },
  { name: 'afk', description: 'Nastaví stav nepřítomnosti' },
  { name: 'diagnose', description: 'Zkontroluje oprávnění a nastavení bota' },
];

export function Commands({ commands, lang }: { commands: Cmd[]; lang: Locale }) {
  const t = DICT[lang].commands;
  const reducedMotion = useReducedMotion();
  const list = (commands.length > 0 ? commands : FALLBACK).map(c=>({...c,description:commandDescription(c,lang)}));

  const grouped = new Map<CatId, Cmd[]>();
  for (const c of [...list].sort((a, b) => a.name.localeCompare(b.name))) {
    const cat = CATEGORY[c.name] ?? 'other';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(c);
  }
  const groups = ORDER.filter((g) => grouped.has(g)).map((g) => ({ id: g, meta: CAT_META[g], cmds: grouped.get(g)! }));

  const [open, setOpen] = useState<CatId | null>(groups[0]?.id ?? null);

  return (
    <section id="prikazy" className="landing-command-library relative py-24">
      <div className="container-page">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Eyebrow n="03">{t.kicker}</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{t.h}</h2>
          <p className="mt-4 text-slate-300/90">{t.sub}</p>
          <span className="command-total">{list.length} {lang === 'cs' ? 'příkazů v přehledu' : 'commands listed'}</span>
        </Reveal>

        <div className="mx-auto mt-12 max-w-3xl space-y-3">
          {groups.map((g, i) => {
            const isOpen = open === g.id;
            return (
              <Reveal key={g.id} delay={i * 0.06}>
                <div className={`command-accordion overflow-hidden rounded-2xl border transition-colors ${isOpen ? 'border-brand-400/40 bg-white/[0.05]' : 'border-white/10 bg-white/[0.03]'}`} data-open={isOpen}>
                  <button
                    onClick={() => setOpen(isOpen ? null : g.id)}
                    className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `command-group-${g.id}` : undefined}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`grid h-9 w-9 place-items-center rounded-xl ring-1 ${g.meta.tile}`} aria-hidden>
                        {g.meta.icon}
                      </span>
                      <span className="text-base font-semibold text-white">{g.meta[lang]}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ring-1 ${g.meta.chip}`}>
                        {g.cmds.length}
                      </span>
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="text-slate-400"
                      aria-hidden
                    >
                      <IconChevronDown width={18} height={18} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        id={`command-group-${g.id}`}
                        initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <ul className="grid gap-1 border-t border-white/5 px-5 py-4 sm:grid-cols-2">
                          {g.cmds.map((c) => (
                            <li
                              key={c.name}
                              className="command-entry flex flex-col gap-0.5 rounded-lg px-3 py-2 transition-colors hover:bg-white/5"
                            >
                              <code className={`w-fit rounded-md px-2 py-0.5 font-mono text-sm ring-1 ${g.meta.chip}`}>
                                /{c.name}
                              </code>
                              <span className="text-xs text-slate-400">{c.description}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
