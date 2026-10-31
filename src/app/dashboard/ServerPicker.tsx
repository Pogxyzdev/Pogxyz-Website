'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { IconArrowLeft, IconCheck, IconExternal, IconSearch, IconUsers, IconX, IconPlus, IconCrown, IconShieldCheck, IconZap } from '@/components/icons';
import type { Locale } from '@/lib/i18n';

export type PickerGuild = { id: string; name: string; icon: string | null; members?: number | null; owner?: boolean };
type Filter = 'all' | 'ready' | 'invite';
type ServerEntry = { guild: PickerGuild; ready: boolean };

function inviteUrl(base: string, guildId?: string) {
  if (!guildId) return base;
  try {
    const url = new URL(base);
    url.searchParams.set('guild_id', guildId);
    return url.toString();
  } catch {
    return `${base}${base.includes('?') ? '&' : '?'}guild_id=${encodeURIComponent(guildId)}`;
  }
}

// Stabilní barevný přechod pro servery bez ikony (podle ID).
function hueFor(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h % 360;
}

const iconSrc = (g: PickerGuild, size = 128) => g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${g.icon.startsWith('a_') ? 'gif' : 'png'}?size=${size}` : null;

export function ServerPicker({ withBot, withoutBot, botInvite, lang }: {
  withBot: PickerGuild[];
  withoutBot: PickerGuild[];
  botInvite: string;
  lang: Locale;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const reducedMotion = useReducedMotion();
  const cs = lang === 'cs';
  const locale = cs ? 'cs-CZ' : 'en-GB';
  const normalizedQuery = query.trim().toLocaleLowerCase(locale);

  const groups = useMemo(() => {
    const matches = (guild: PickerGuild) => !normalizedQuery || guild.name.toLocaleLowerCase(locale).includes(normalizedQuery) || guild.id.includes(normalizedQuery);
    return {
      ready: filter === 'invite' ? [] : withBot.filter(matches).map((guild): ServerEntry => ({ guild, ready: true })),
      invite: filter === 'ready' ? [] : withoutBot.filter(matches).map((guild): ServerEntry => ({ guild, ready: false })),
    };
  }, [filter, locale, normalizedQuery, withBot, withoutBot]);
  const count = groups.ready.length + groups.invite.length;
  const totalMembers = withBot.reduce((sum, g) => sum + (g.members ?? 0), 0);
  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: cs ? 'Všechny' : 'All', count: withBot.length + withoutBot.length },
    { id: 'ready', label: cs ? 'S Pogxyz' : 'With Pogxyz', count: withBot.length },
    { id: 'invite', label: cs ? 'K pozvání' : 'To invite', count: withoutBot.length },
  ];

  return <section className="sp" aria-label={cs ? 'Výběr serveru' : 'Choose a server'}>
    <div className="sp-stats">
      <div className="sp-stat"><span className="sp-stat-icon is-ready"><IconShieldCheck width={18} height={18} /></span><div><strong>{withBot.length}</strong><small>{cs ? 'serverů s Pogxyz' : 'servers with Pogxyz'}</small></div></div>
      <div className="sp-stat"><span className="sp-stat-icon"><IconPlus width={18} height={18} /></span><div><strong>{withoutBot.length}</strong><small>{cs ? 'můžeš pozvat' : 'ready to invite'}</small></div></div>
      <div className="sp-stat"><span className="sp-stat-icon"><IconUsers width={18} height={18} /></span><div><strong>{totalMembers ? totalMembers.toLocaleString(locale) : '—'}</strong><small>{cs ? 'členů pod ochranou' : 'members protected'}</small></div></div>
    </div>

    <div className="sp-toolbar">
      <div className="sp-filters" role="group" aria-label={cs ? 'Filtrovat servery' : 'Filter servers'}>
        {filters.map(({ id, label, count: total }) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}<span>{total}</span></button>)}
      </div>
      <div className="sp-search">
        <IconSearch width={17} height={17} aria-hidden />
        <label htmlFor="picker-server-search" className="sr-only">{cs ? 'Hledat server' : 'Search servers'}</label>
        <input id="picker-server-search" type="search" autoComplete="off" placeholder={cs ? 'Hledat server nebo ID…' : 'Search server or ID…'} value={query} onChange={(event) => setQuery(event.target.value)} />
        {query && <button type="button" aria-label={cs ? 'Vymazat hledání' : 'Clear search'} onClick={() => setQuery('')}><IconX width={15} height={15} /></button>}
      </div>
    </div>
    <p className="sr-only" role="status" aria-live="polite">{cs ? `Zobrazeno ${count} serverů` : `Showing ${count} servers`}</p>

    {groups.ready.length > 0 && <Group title={cs ? 'Tvoje servery s Pogxyz' : 'Your servers with Pogxyz'} note={cs ? 'Otevři dashboard a nastav funkce.' : 'Open the dashboard and configure features.'} entries={groups.ready} botInvite={botInvite} lang={lang} reduced={!!reducedMotion} />}
    {groups.invite.length > 0 && <Group title={cs ? 'Pozvi Pogxyz' : 'Invite Pogxyz'} note={cs ? 'Servery, které spravuješ, ale Pogxyz na nich zatím není.' : 'Servers you manage where Pogxyz is not yet added.'} entries={groups.invite} botInvite={botInvite} lang={lang} reduced={!!reducedMotion}
      extra={<a className="sp-card sp-card-add" href={inviteUrl(botInvite)} target="_blank" rel="noopener noreferrer"><span className="sp-add-icon"><IconPlus width={22} height={22} /></span><strong>{cs ? 'Jiný server' : 'Another server'}</strong><small>{cs ? 'Vyber server přímo na Discordu' : 'Pick a server on Discord'}</small></a>} />}

    {count === 0 && <div className="sp-empty"><span className="sp-empty-icon"><IconSearch width={22} height={22} /></span><h2>{normalizedQuery ? (cs ? 'Tenhle server tu nevidím.' : 'No server found.') : (cs ? 'V této skupině zatím nic není.' : 'Nothing in this group yet.')}</h2><p>{normalizedQuery ? (cs ? 'Zkus jiný název, ID nebo filtr.' : 'Try another name, ID or filter.') : (cs ? 'Zobrazují se jen servery, kde máš oprávnění Spravovat server.' : 'Only servers where you have Manage Server appear here.')}</p>{(normalizedQuery || filter !== 'all') && <button type="button" className="btn-ghost" onClick={() => { setQuery(''); setFilter('all'); }}>{cs ? 'Zobrazit všechny servery' : 'Show all servers'}</button>}</div>}
  </section>;
}

function Group({ title, note, entries, botInvite, lang, reduced, extra }: { title: string; note: string; entries: ServerEntry[]; botInvite: string; lang: Locale; reduced: boolean; extra?: ReactNode }) {
  return <div className="sp-group">
    <div className="sp-group-head"><div><h2>{title}<span>{entries.length}</span></h2><p>{note}</p></div></div>
    <div className="sp-grid">
      {entries.map(({ guild, ready }, index) => (
        <motion.div key={guild.id} initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.28, delay: reduced ? 0 : Math.min(index, 8) * 0.035, ease: [0.23, 1, 0.32, 1] }}>
          <Card guild={guild} ready={ready} botInvite={botInvite} lang={lang} />
        </motion.div>
      ))}
      {extra}
    </div>
  </div>;
}

function Card({ guild, ready, botInvite, lang }: { guild: PickerGuild; ready: boolean; botInvite: string; lang: Locale }) {
  const cs = lang === 'cs';
  const src = iconSrc(guild);
  const hue = hueFor(guild.id);
  const initials = Array.from(guild.name.trim()).slice(0, 2).join('').toLocaleUpperCase(cs ? 'cs-CZ' : 'en-GB');
  const body = <>
    <span className="sp-banner" aria-hidden style={src ? { backgroundImage: `url("${src}")` } : { background: `linear-gradient(135deg, hsl(${hue} 55% 32%), hsl(${(hue + 50) % 360} 60% 20%))` }} />
    <span className="sp-card-top">
      <span className="sp-avatar">{src ? <Image src={src} alt="" width={56} height={56} unoptimized /> : <span style={{ background: `hsl(${hue} 50% 38%)` }}>{initials}</span>}</span>
      <span className={`sp-state ${ready ? 'is-ready' : ''}`}>{ready ? <><IconCheck width={12} height={12} />{cs ? 'Připojeno' : 'Connected'}</> : <><IconZap width={12} height={12} />{cs ? 'Bez bota' : 'No bot'}</>}</span>
    </span>
    <span className="sp-card-body">
      <strong title={guild.name}>{guild.name}</strong>
      <span className="sp-meta">
        {guild.owner ? <span className="sp-role is-owner"><IconCrown width={12} height={12} />{cs ? 'Vlastník' : 'Owner'}</span> : <span className="sp-role">{cs ? 'Správce' : 'Manager'}</span>}
        {typeof guild.members === 'number' && <span><IconUsers width={13} height={13} />{guild.members.toLocaleString(cs ? 'cs-CZ' : 'en-GB')}</span>}
      </span>
    </span>
    <span className={`sp-action ${ready ? 'is-primary' : ''}`}>
      {ready ? (cs ? 'Spravovat' : 'Manage') : (cs ? 'Pozvat bota' : 'Invite bot')}
      {ready ? <IconArrowLeft width={15} height={15} className="rotate-180" /> : <IconExternal width={14} height={14} />}
    </span>
  </>;
  return ready
    ? <Link className="sp-card" href={`/dashboard/${guild.id}`}>{body}</Link>
    : <a className="sp-card is-invite" href={inviteUrl(botInvite, guild.id)} target="_blank" rel="noopener noreferrer">{body}<span className="sr-only">{cs ? 'Otevře novou kartu.' : 'Opens a new tab.'}</span></a>;
}
