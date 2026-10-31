'use client';
import { MaintenanceBanner } from '@/components/MaintenanceBanner';
import { DiscardPanel } from '@/components/DiscardPanel';
import { SelectionLocale } from '@/components/ResourceSelect';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Drawer } from 'vaul';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Command } from 'cmdk';
import { signOut } from 'next-auth/react';
import { LocalClock } from '@/components/LocalClock';
import { BotAvatar } from '@/components/BotAvatar';
import { LangSwitch } from '@/components/LangSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CatWatermark } from '@/components/CatWatermark';
import { DICT, type Locale } from '@/lib/i18n';
import { EASE } from '@/lib/motion';
import { DashboardTips } from '@/components/DashboardTips';
import { DiscordIdentity, type DiscordIdentityData } from '@/components/DiscordIdentity';
import { IconShield, IconGift, IconMenu, IconX, IconSearch, IconChevronDown, IconPlus, IconArrowLeft, IconLogOut } from '@/components/icons';
import './guild-shell.css';
import './dashboard-controls.css';

export type ShellGuild = { id: string; name: string; icon: string | null };
export type ShellPanel = { id: string; icon: ReactNode; label: string; node: ReactNode; status?: 'on' | 'off' };

const PANEL_GROUPS = [
  { id: 'overview', ids: ['prehled', 'statistiky', 'akce'] },
  { id: 'server-protection', ids: ['overeni', 'automod', 'anti-raid'] },
  { id: 'setup', ids: ['nastaveni', 'uvitani'] },
  { id: 'community', ids: ['navrhy', 'pozvanky', 'tickety', 'youtube', 'leveling', 'voice', 'starboard', 'loa', 'staff-shifts', 'qod-boost'] },
  { id: 'tools', ids: ['navody', 'prikazy', 'embedy'] },
  { id: 'events', ids: ['e-obecne', 'e-sezony', 'e-eco', 'e-gw', 'e-ach'] },
] as const;

const PANEL_DESCRIPTIONS: Record<string, { cs: string; en: string }> = {
  youtube: { cs: 'Nová videa od oblíbených tvůrců přímo ve tvé komunitě.', en: 'New uploads from your favorite creators, delivered to your community.' },
  navody: { cs: 'Krátké návody, které tě provedou nastavením krok za krokem.', en: 'Short guides that take you through setup, step by step.' },
  prehled: { cs: 'To nejdůležitější, co se právě děje na serveru.', en: 'The most important things happening on your server.' },
  statistiky: { cs: 'Jak se komunita vyvíjí a kde je nejaktivnější.', en: 'See how your community grows and where it is most active.' },
  akce: { cs: 'Poslední kroky moderátorů na jednom místě.', en: 'Recent moderation actions in one place.' },
  nastaveni: { cs: 'Základní nastavení a chování bota na serveru.', en: 'Set up how the bot behaves on this server.' },
  uvitani: { cs: 'Přivítej nové členy a nastav jejich první kroky.', en: 'Welcome new members and guide their first steps.' },
  overeni: { cs: 'Ochrana serveru před podezřelými účty.', en: 'Help protect your server from suspicious accounts.' },
  automod: { cs: 'Pravidla, která hlídají chat za tebe.', en: 'Rules that help you keep the chat safe.' },
  'anti-raid': { cs: 'Detekuj náhlé vlny nových účtů bez plošného lockdownu.', en: 'Detect sudden waves of new accounts without a server-wide lockdown.' },
  tickety: { cs: 'Připrav prostor pro dotazy a podporu členů.', en: 'Set up a place for member questions and support.' },
  navrhy: { cs: 'Nápady od komunity s hlasováním a rozhodnutím týmu.', en: 'Community ideas with voting and team decisions.' },
  pozvanky: { cs: 'Kdo koho pozval, žebříček zvačů a odměny za pozvánky.', en: 'Who invited whom, a top inviters board and invite rewards.' },
  leveling: { cs: 'Odměň aktivitu členů a nastav postup úrovněmi.', en: 'Reward active members and configure leveling.' },
  voice: { cs: 'Dočasné hlasové kanály podle potřeb členů.', en: 'Temporary voice rooms that adapt to your members.' },
  starboard: { cs: 'Uchovej oblíbené příspěvky komunity.', en: 'Keep the community’s favorite messages in view.' },
  loa: { cs: 'Přehled volna a dostupnosti tvého týmu.', en: 'Track your staff team’s time off and availability.' },
  'staff-shifts': { cs: 'Směny moderátorů, aktivita v chatu a denní přehled dostupnosti.', en: 'Track moderator shifts, chat activity and daily availability.' },
  'qod-boost': { cs: 'Denní otázky a vlastní oznámení serverových boostů.', en: 'Daily questions and custom server boost announcements.' },
  prikazy: { cs: 'Zapni jen příkazy, které se na serveru hodí.', en: 'Enable the commands your server needs.' },
  embedy: { cs: 'Vytvářej zprávy, které vypadají přesně podle tebe.', en: 'Create messages that look the way you want.' },
  'e-obecne': { cs: 'Nastav herní příkazy pro svou komunitu.', en: 'Configure game commands for your community.' },
  'e-sezony': { cs: 'Sezónní akce a jejich nastavení.', en: 'Seasonal activities and their settings.' },
  'e-eco': { cs: 'Ekonomika a odměny pro tvůj server.', en: 'Economy and rewards for your server.' },
  'e-gw': { cs: 'Soutěže a odměny pro členy.', en: 'Giveaways and prizes for your members.' },
  'e-ach': { cs: 'Úspěchy, které motivují komunitu.', en: 'Achievements that motivate your community.' },
};

const iconUrl = (g: ShellGuild) =>
  g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128` : 'https://cdn.discordapp.com/embed/avatars/0.png';

function GuildSwitcher({ lang, current, guilds }: { lang: Locale; current: ShellGuild; guilds: ShellGuild[] }) {
  const t = DICT[lang].dash;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const reduced = useReducedMotion();

  useEffect(() => {
    const onClick = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onClick);
    return () => document.removeEventListener('pointerdown', onClick);
  }, []);

  return (
    <div className="guild-switcher relative" ref={ref} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (event.key === 'ArrowDown' && event.target === triggerRef.current) {
        event.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => listRef.current?.querySelector<HTMLAnchorElement>('a')?.focus());
      }
    }}>
      <motion.button
        ref={triggerRef}
        type="button"
        whileTap={reduced ? undefined : { scale: 0.98 }}
        onClick={() => setOpen((v) => !v)}
        className="guild-switcher-trigger flex w-full cursor-pointer items-center gap-3 text-left transition-colors"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t.switchServer}: ${current.name}`}
      >
        <Image src={iconUrl(current)} alt="" width={40} height={40} className="guild-switcher-avatar h-10 w-10" unoptimized />
        <span className="min-w-0 flex-1">
          <span className="guild-switcher-name block truncate font-semibold text-white">{current.name}</span>
          <span className="guild-switcher-caption block">{t.switchServer}</span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: reduced ? 0 : 0.2 }} className="text-slate-400" aria-hidden>
          <IconChevronDown width={16} height={16} />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={listRef}
            id={listId}
            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.18, ease: EASE.out }}
            style={{ transformOrigin: 'top center' }}
            className="guild-switcher-list absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto p-1.5"
          >
            {guilds.filter((g) => g.id !== current.id).map((g, i) => (
              <motion.div key={g.id} initial={reduced ? false : { opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduced ? 0 : Math.min(0.02 * i, 0.16) }}>
                <Link
                  href={`/dashboard/${g.id}`}
                  onClick={() => setOpen(false)}
                  className="guild-switcher-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <Image src={iconUrl(g)} alt="" width={28} height={28} className="h-7 w-7 rounded-lg" unoptimized />
                  <span className="truncate">{g.name}</span>
                </Link>
              </motion.div>
            ))}
            <Link href="/dashboard" onClick={() => setOpen(false)} className="guild-switcher-link mt-1 flex items-center gap-3 rounded-xl border-t border-white/5 px-3 py-2.5 text-sm text-brand-300 transition-colors hover:bg-white/5">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-500/15 ring-1 ring-brand-400/25">
                <IconPlus width={14} height={14} />
              </span>
              {DICT[lang].dash.addMore}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function GuildShell({
  lang,
  current,
  guilds,
  botAvatar,
  header,
  panels,
  user,
  botOnline,
}: {
  lang: Locale;
  user?: DiscordIdentityData;
  botOnline?: boolean;
  current: ShellGuild;
  guilds: ShellGuild[];
  botAvatar: string | null;
  header: ReactNode;
  panels: ShellPanel[];
}) {
  const t = DICT[lang].dash;
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduced = useReducedMotion();
  const [visited, setVisited] = useState<string[]>([]);
  const pendingPanelFocus = useRef<string | null>(null);
  const panelNodes = useRef<Record<string, HTMLDivElement | null>>({});
  const activeBot = 'main';

  // ⌘K / Ctrl+K — rychlé přepínání sekcí a serverů (klasika profi dashboardů).
  // Bez animace otevření: klávesová akce má být okamžitá (Emil).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const activePanels = panels;
  const [active, setActive] = useState(panels[0]?.id ?? '');
  const activePanel = activePanels.find((p) => p.id === active) ?? activePanels[0];

  useEffect(() => {
    const readPanel = () => {
      const id = window.location.hash.slice(1) || panels[0]?.id;
      if (!panels.some(panel => panel.id === id)) return;
      pendingPanelFocus.current = id;
      setActive(id);
      setMobileOpen(false);
    };
    readPanel();
    window.addEventListener('hashchange', readPanel);
    window.addEventListener('popstate', readPanel);
    return () => { window.removeEventListener('hashchange', readPanel); window.removeEventListener('popstate', readPanel); };
  }, [panels]);

  useEffect(() => {
    const key = activeBot + ':' + activePanel?.id;
    setVisited(old => old.includes(key) ? old : [...old, key]);
  }, [activeBot, activePanel?.id]);
  useEffect(() => {
    const id = activePanel?.id;
    if (!id || pendingPanelFocus.current !== id) return;
    const timeout = window.setTimeout(() => {
      const node = panelNodes.current[id];
      if (!node) return;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      pendingPanelFocus.current = null;
    }, reduced ? 0 : 210);
    return () => window.clearTimeout(timeout);
  }, [activePanel?.id, reduced]);
  const selectPanel = (id: string) => {
    if (!activePanels.some(panel => panel.id === id)) return;
    if (id !== active) {
      pendingPanelFocus.current = id;
      setActive(id);
      window.history.pushState(null, '', `#${id}`);
    }
    setMobileOpen(false);
  };
  const groupLabels: Record<string, string> = lang === 'cs'
    ? { overview: 'Přehled serveru', 'server-protection': 'Ochrana serveru', setup: 'Základní nastavení', community: 'Komunita', tools: 'Nástroje', events: 'Eventy', other: 'Další' }
    : { overview: 'Server overview', 'server-protection': 'Server protection', setup: 'Server setup', community: 'Community', tools: 'Tools', events: 'Events', other: 'More' };
  const navGroups: Array<{ id: string; label: string; items: ShellPanel[] }> = PANEL_GROUPS.map((group) => ({
    id: group.id,
    label: groupLabels[group.id],
    items: group.ids.map((id) => activePanels.find((panel) => panel.id === id)).filter((panel): panel is ShellPanel => !!panel),
  })).filter((group) => group.items.length > 0);
  const otherPanels = activePanels.filter((panel) => !PANEL_GROUPS.some((group) => (group.ids as readonly string[]).includes(panel.id)));
  if (otherPanels.length) navGroups.push({ id: 'other', label: groupLabels.other, items: otherPanels });
  const activeGroup = navGroups.find((group) => group.items.some((panel) => panel.id === activePanel?.id));
  const activeDescription = PANEL_DESCRIPTIONS[activePanel?.id ?? '']?.[lang];
  // Sbalené skupiny navigace (pamatují se v prohlížeči); skupina s aktivní sekcí je vždy otevřená.
  const [collapsed, setCollapsed] = useState<string[]>([]);
  useEffect(() => {
    try { const raw = localStorage.getItem('pog-nav-collapsed'); if (raw) setCollapsed(JSON.parse(raw)); } catch {}
  }, []);
  const toggleGroup = (id: string) => setCollapsed((old) => {
    const next = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
    try { localStorage.setItem('pog-nav-collapsed', JSON.stringify(next)); } catch {}
    return next;
  });
  const navButtons = (compact: boolean) => navGroups.map((group) => {
    const isOpen = compact || !collapsed.includes(group.id) || group.id === activeGroup?.id;
    const activeCount = group.items.filter((p) => p.status === 'on').length;
    return (
    <div key={group.id} className="module-nav-group-block" data-open={isOpen}>
      {compact ? <p className="module-nav-group">{group.label}</p> : (
        <button type="button" className="module-nav-group module-nav-group-toggle" onClick={() => toggleGroup(group.id)} aria-expanded={isOpen}>
          <span>{group.label}</span>
          {activeCount > 0 && <span className="module-nav-group-count" title={lang === 'cs' ? 'Zapnuté moduly' : 'Enabled modules'}>{activeCount}</span>}
          <IconChevronDown width={13} height={13} className="module-nav-group-chevron" aria-hidden />
        </button>
      )}
      <div className="module-nav-group-items" hidden={!isOpen}>
        {group.items.map((panel) => {
          const isActive = panel.id === activePanel?.id;
          return (
            <div key={panel.id} className="module-nav-item">
              <motion.button
                type="button"
                whileTap={reduced ? undefined : { scale: 0.98 }}
                onClick={() => selectPanel(panel.id)}
                className="module-nav-button relative flex w-full cursor-pointer items-center gap-3 text-left font-medium transition-colors"
                aria-current={isActive ? 'page' : undefined}
              >
                {isActive && (
                  <motion.span
                    layoutId={reduced ? undefined : compact ? 'tab-pill-mobile' : 'tab-pill'}
                    className="active-module-indicator absolute inset-0 -z-10"
                    transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="module-nav-icon" aria-hidden>{panel.icon}</span>
                <span className="module-nav-label">{panel.label}</span>
                {panel.status && <span className="module-nav-status" data-on={panel.status === 'on'} title={panel.status === 'on' ? (lang === 'cs' ? 'Zapnuto' : 'Enabled') : (lang === 'cs' ? 'Vypnuto' : 'Disabled')} aria-label={panel.status === 'on' ? (lang === 'cs' ? 'zapnuto' : 'enabled') : (lang === 'cs' ? 'vypnuto' : 'disabled')} />}
              </motion.button>
            </div>
          );
        })}
      </div>
    </div>
    );
  });

  return (
    <SelectionLocale.Provider value={lang}><div className="pog-dashboard min-h-screen" data-surface="dash">
      {/* Jednobarevné pozadí dashboardu — překryje hvězdné nebe z layoutu
          (-z-20), ale nechá nad sebou šedou kočku (-z-10). */}
      <div className="workspace-backdrop pointer-events-none fixed inset-0 -z-[15]" aria-hidden/>

      <aside className="guild-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col lg:flex">
        <Link href="/" className="guild-sidebar-brand flex items-center gap-2.5" aria-label="Pogxyz">
          <span className="guild-sidebar-brand-mark">
            {botAvatar ? (
              <Image src={botAvatar} alt="" width={38} height={38} className="guild-sidebar-brand-avatar h-[38px] w-[38px]" unoptimized />
            ) : (
              <BotAvatar size={38} className="guild-sidebar-brand-avatar rounded-full"/>
            )}
            {botOnline !== undefined && <span className="guild-sidebar-bot-dot" data-online={botOnline} title={botOnline ? (lang === 'cs' ? 'Bot je online' : 'Bot is online') : (lang === 'cs' ? 'Bot je offline' : 'Bot is offline')} />}
          </span>
          <span className="guild-sidebar-brand-copy"><strong>Pogxyz</strong><small>{lang === 'cs' ? 'SPRÁVA SERVERU' : 'SERVER CONSOLE'}</small></span>
        </Link>

        <div className="guild-sidebar-server">
          <p className="guild-sidebar-label">{lang === 'cs' ? 'Aktivní server' : 'Active server'}</p>
          <GuildSwitcher lang={lang} current={current} guilds={guilds} />
          <button
            onClick={() => setPaletteOpen(true)}
            className="guild-search-button flex w-full cursor-pointer items-center justify-between"
            aria-label={lang === 'cs' ? 'Rychlé hledání sekcí' : 'Quick search for sections'}
          >
            <span className="flex items-center gap-2"><IconSearch width={15} height={15} aria-hidden />{lang === 'cs' ? 'Najít sekci…' : 'Find a section…'}</span>
            <kbd>Ctrl K</kbd>
          </button>
        </div>

        <nav className="desktop-module-nav" aria-label={lang === 'cs' ? 'Sekce nastavení serveru' : 'Server settings sections'}>
          {navButtons(false)}
        </nav>

        <div className="guild-sidebar-footer">
          <div className="guild-sidebar-preferences flex items-center gap-2">
            <LangSwitch lang={lang} />
            <ThemeToggle />
            <Link href="/dashboard" className="guild-sidebar-back-icon" title={t.backServers.replace('← ', '')} aria-label={t.backServers.replace('← ', '')}>
              <IconArrowLeft width={16} height={16} aria-hidden />
            </Link>
          </div>
          <div className="guild-sidebar-user">
            {user?.image ? <Image src={user.image} alt="" width={34} height={34} unoptimized /> : <span className="guild-sidebar-user-fallback">{(user?.name ?? '?').slice(0, 1).toUpperCase()}</span>}
            <span className="min-w-0 flex-1"><strong>{user?.name ?? (lang === 'cs' ? 'Přihlášený uživatel' : 'Signed-in user')}</strong><small>{lang === 'cs' ? 'Správce serveru' : 'Server manager'}</small></span>
            <button type="button" onClick={() => signOut({ callbackUrl: '/' })} className="guild-sidebar-signout-icon" title={t.signout} aria-label={t.signout}>
              <IconLogOut width={16} height={16} aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <div className="compact-dashboard-nav lg:hidden">
        <div className="compact-dashboard-top">
          <Link href="/" aria-label="Pogxyz"><BotAvatar src={botAvatar} size={34} className="rounded-full"/></Link>
          <div className="compact-server-heading"><span className="compact-server-name">{current.name}</span><small>{lang === 'cs' ? 'Správa serveru' : 'Server dashboard'}</small></div>
          <LocalClock lang={lang}/>
          <button type="button" onClick={() => setMobileOpen(true)} aria-label={lang === 'cs' ? 'Otevřít navigaci dashboardu' : 'Open dashboard navigation'} className="compact-menu-button"><IconMenu width={20} height={20}/></button>
        </div>
        <div className="compact-current-module">
          <span><span aria-hidden>{activePanel?.icon}</span>{activePanel?.label}</span>
          <div className="compact-current-actions"><DiscordIdentity user={user}/><button type="button" onClick={() => setPaletteOpen(true)} aria-label={lang === 'cs' ? 'Vyhledat modul' : 'Find a module'}><IconSearch width={17} height={17}/></button></div>
        </div>
      </div>
      <Drawer.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Drawer.Portal><Drawer.Overlay className="module-drawer-overlay"/><Drawer.Content className="module-drawer">
          <div className="module-drawer-handle" aria-hidden/><div className="module-drawer-title"><Drawer.Title>{lang === 'cs' ? 'Správa serveru' : 'Server management'}</Drawer.Title><Drawer.Close aria-label={lang === 'cs' ? 'Zavřít menu' : 'Close menu'}><IconX width={20} height={20}/></Drawer.Close></div>
          <Drawer.Description className="sr-only">{lang === 'cs' ? 'Vyber server nebo sekci nastavení.' : 'Choose a server or a settings section.'}</Drawer.Description>
          <div className="module-drawer-scroll"><GuildSwitcher lang={lang} current={current} guilds={guilds}/><nav className="mt-4" aria-label={lang === 'cs' ? 'Sekce nastavení serveru' : 'Server settings sections'}>{navButtons(true)}</nav><div className="module-drawer-footer"><div className="module-drawer-preferences"><LangSwitch lang={lang}/><ThemeToggle/></div><div className="module-drawer-links"><Link href="/dashboard">{t.backServers.replace('← ', '')}</Link><a href="/podpora">{lang === 'cs' ? 'Podpora' : 'Support'}</a><button type="button" onClick={() => signOut({ callbackUrl: '/' })}><IconLogOut width={16} height={16} aria-hidden/>{t.signout}</button></div></div></div>
        </Drawer.Content></Drawer.Portal>
      </Drawer.Root>

      {/* Command palette (cmdk) — bez enter animace, klávesové akce jsou okamžité */}
          <Command.Dialog open={paletteOpen} onOpenChange={setPaletteOpen} overlayClassName="command-overlay" contentClassName="command-dialog"
            label={lang === 'cs' ? 'Rychlé hledání' : 'Quick search'}
            className="w-[min(34rem,92vw)] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#14141b] shadow-2xl shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <Command.Input
              autoFocus
              placeholder={lang === 'cs' ? 'Hledej sekci nebo server…' : 'Search a section or server…'}
              className="w-full border-b border-white/[0.07] bg-transparent px-4 py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
            />
            <Command.List className="max-h-72 overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-center text-sm text-slate-500">
                {lang === 'cs' ? 'Nic nenalezeno.' : 'Nothing found.'}
              </Command.Empty>
              {navGroups.map((group) => (
                <Command.Group key={group.id} heading={group.label} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-500">
                  {group.items.map((panel) => (
                    <Command.Item
                      key={panel.id}
                      value={panel.label}
                      onSelect={() => {
                        selectPanel(panel.id);
                        setPaletteOpen(false);
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 data-[selected=true]:bg-brand-500/15 data-[selected=true]:text-white"
                    >
                      <span className="text-brand-300" aria-hidden>{panel.icon}</span>
                      {panel.label}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
              <Command.Group heading={lang === 'cs' ? 'Servery' : 'Servers'} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-500">
                {guilds.filter((g) => g.id !== current.id).map((g) => (
                  <Command.Item
                    key={g.id}
                    value={g.name}
                    onSelect={() => {
                      setPaletteOpen(false);
                      router.push(`/dashboard/${g.id}`);
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 data-[selected=true]:bg-brand-500/15 data-[selected=true]:text-white"
                  >
                    <Image src={iconUrl(g)} alt="" width={20} height={20} className="h-5 w-5 rounded-md" unoptimized />
                    {g.name}
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command.Dialog>

      <header className="dashboard-topbar">
        <div className="dashboard-topbar-location"><span className="topbar-label">POGXYZ / DASHBOARD</span><strong>{current.name}</strong></div>
        <div className="dashboard-topbar-right"><a href="/podpora">{lang === 'cs' ? 'Podpora' : 'Support'}</a><DiscordIdentity user={user}/><LocalClock lang={lang}/></div>
      </header>
      <main className="dashboard-workspace relative px-5 py-8 lg:pl-80 lg:pr-10">
        <CatWatermark fixed />

        <MaintenanceBanner />
        {header}
        <div className="dashboard-section-heading">
          <span className="dashboard-section-kicker">{activeGroup?.label ?? (lang === 'cs' ? 'Nastavení' : 'Settings')}</span>
          <div className="dashboard-section-heading-main">
            <span className="dashboard-section-icon" aria-hidden>{activePanel?.icon}</span>
            <div>
              <h1>{activePanel?.label}</h1>
              {activeDescription && <p>{activeDescription}</p>}
            </div>
          </div>
        </div>

        {/* Keep visited panels mounted so switching modules preserves unsaved form values. */}
        <div className="dashboard-panel-stack">
          {panels.map(p => ({p, bot: 'main'})).map(({p, bot}) => {
            const selected = bot === activeBot && p.id === activePanel?.id;
            if (!selected && !visited.includes(bot + ':' + p.id)) return null;
            return <motion.div key={bot + ':' + p.id} ref={(node) => { panelNodes.current[p.id] = node; }} hidden={!selected} tabIndex={-1} initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 8 }} animate={selected ? { opacity: 1, y: 0 } : { opacity: 0, y: reduced ? 0 : 8 }} transition={{ duration: reduced ? 0 : 0.22, ease: EASE.out }} className="dashboard-panel" role="region" aria-label={p.label}><DiscardPanel>{p.node}</DiscardPanel></motion.div>;
          })}
        </div>
      </main>
      <DashboardTips lang={lang}/>
    </div></SelectionLocale.Provider>
  );
}
