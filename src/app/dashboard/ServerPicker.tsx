'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { IconArrowLeft, IconCheck, IconExternal, IconSearch, IconUsers, IconX } from '@/components/icons';
import type { Locale } from '@/lib/i18n';

export type PickerGuild = { id: string; name: string; icon: string | null; members?: number | null };
type Filter = 'all' | 'ready' | 'invite';
type ServerEntry = { guild: PickerGuild; ready: boolean };

function inviteUrl(base: string, guildId: string) {
  try {
    const url = new URL(base);
    url.searchParams.set('guild_id', guildId);
    return url.toString();
  } catch {
    return `${base}${base.includes('?') ? '&' : '?'}guild_id=${encodeURIComponent(guildId)}`;
  }
}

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
  const normalizedQuery = query.trim().toLocaleLowerCase(lang === 'cs' ? 'cs-CZ' : 'en-GB');

  const groups = useMemo(() => {
    const matches = (guild: PickerGuild) => !normalizedQuery ||
      guild.name.toLocaleLowerCase(lang === 'cs' ? 'cs-CZ' : 'en-GB').includes(normalizedQuery) ||
      guild.id.includes(normalizedQuery);
    return {
      ready: filter === 'invite' ? [] : withBot.filter(matches).map((guild): ServerEntry => ({ guild, ready: true })),
      invite: filter === 'ready' ? [] : withoutBot.filter(matches).map((guild): ServerEntry => ({ guild, ready: false })),
    };
  }, [filter, lang, normalizedQuery, withBot, withoutBot]);
  const count = groups.ready.length + groups.invite.length;
  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: cs ? 'Všechny' : 'All', count: withBot.length + withoutBot.length },
    { id: 'ready', label: cs ? 'Ke správě' : 'Manage', count: withBot.length },
    { id: 'invite', label: cs ? 'Přidat bota' : 'Add bot', count: withoutBot.length },
  ];

  return <section className="picker-directory" aria-label={cs ? 'Výběr serveru' : 'Choose a server'}>
    <div className="picker-toolbar">
      <div className="picker-filters" role="group" aria-label={cs ? 'Filtrovat servery' : 'Filter servers'}>
        {filters.map(({ id, label, count: total }) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}><span>{label}</span><span className="picker-filter-count">{total}</span></button>)}
      </div>
      <div className="picker-search">
        <IconSearch width={19} height={19} />
        <label htmlFor="picker-server-search" className="sr-only">{cs ? 'Hledat server' : 'Search servers'}</label>
        <input id="picker-server-search" type="search" autoComplete="off" placeholder={cs ? 'Hledat server nebo ID…' : 'Search server or ID…'} value={query} onChange={(event) => setQuery(event.target.value)} />
        {query && <button type="button" aria-label={cs ? 'Vymazat hledání' : 'Clear search'} onClick={() => setQuery('')}><IconX width={16} height={16} /></button>}
      </div>
    </div>
    <p className="picker-result-count" role="status" aria-live="polite">{cs ? `Zobrazeno ${count} z ${withBot.length + withoutBot.length} serverů` : `Showing ${count} of ${withBot.length + withoutBot.length} servers`}</p>
    {groups.ready.length > 0 && <ServerGroup title={cs ? 'Připravené ke správě' : 'Ready to manage'} note={cs ? 'Pogxyz už je na těchto serverech.' : 'Pogxyz is already on these servers.'} entries={groups.ready} botInvite={botInvite} lang={lang} reducedMotion={Boolean(reducedMotion)} />}
    {groups.invite.length > 0 && <ServerGroup title={cs ? 'Pozvat Pogxyz' : 'Invite Pogxyz'} note={cs ? 'Bota můžeš přidat na některý ze svých serverů.' : 'Add the bot to one of your servers.'} entries={groups.invite} botInvite={botInvite} lang={lang} reducedMotion={Boolean(reducedMotion)} />}
    {count === 0 && <div className="picker-empty"><span className="picker-empty-icon"><IconSearch width={23} height={23} /></span><h2>{normalizedQuery ? (cs ? 'Tenhle server tu nevidím.' : 'No server found.') : (cs ? 'V této skupině zatím nic není.' : 'Nothing in this group yet.')}</h2><p>{normalizedQuery ? (cs ? 'Zkus jiný název, ID nebo filtr.' : 'Try another name, ID or filter.') : (cs ? 'Zobrazují se tu jen servery, které můžeš spravovat.' : 'Only servers you can manage appear here.')}</p>{(normalizedQuery || filter !== 'all') && <button type="button" onClick={() => { setQuery(''); setFilter('all'); }}>{cs ? 'Zobrazit všechny servery' : 'Show all servers'}</button>}</div>}
  </section>;
}

function ServerGroup({ title, note, entries, botInvite, lang, reducedMotion }: { title: string; note: string; entries: ServerEntry[]; botInvite: string; lang: Locale; reducedMotion: boolean }) {
  return <div className="picker-group">
    <div className="picker-group-heading"><div><h2>{title}</h2><p>{note}</p></div><span>{entries.length}</span></div>
    <div className="picker-list">{entries.map(({ guild, ready }, index) => <motion.div key={guild.id} initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.24, delay: reducedMotion ? 0 : Math.min(index, 5) * 0.035 }}>
      {ready ? <Link className="picker-server" href={`/dashboard/${guild.id}`}><ServerRow guild={guild} ready lang={lang} /></Link> : <a className="picker-server picker-server-invite" href={inviteUrl(botInvite, guild.id)} target="_blank" rel="noopener noreferrer"><ServerRow guild={guild} ready={false} lang={lang} /><span className="sr-only">{lang === 'cs' ? 'Otevře novou kartu.' : 'Opens a new tab.'}</span></a>}
    </motion.div>)}</div>
  </div>;
}

function ServerRow({ guild, ready, lang }: { guild: PickerGuild; ready: boolean; lang: Locale }) {
  const cs = lang === 'cs';
  return <>
    <span className="picker-server-icon">{guild.icon ? <Image src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`} alt="" width={50} height={50} unoptimized /> : <span>{Array.from(guild.name.trim()).slice(0, 2).join('').toLocaleUpperCase(cs ? 'cs-CZ' : 'en-GB')}</span>}</span>
    <span className="picker-server-copy"><strong>{guild.name}</strong><span>{typeof guild.members === 'number' ? <><IconUsers width={15} height={15} /> {guild.members.toLocaleString(cs ? 'cs-CZ' : 'en-GB')} {cs ? 'členů' : 'members'}</> : ready ? (cs ? 'Otevřít nastavení a funkce' : 'Open settings and features') : (cs ? 'Pogxyz tu zatím není' : 'Pogxyz has not been added')}</span></span>
    <span className={`picker-state ${ready ? 'picker-state-ready' : ''}`}>{ready && <IconCheck width={14} height={14} />}{ready ? (cs ? 'Připojeno' : 'Connected') : (cs ? 'K dispozici' : 'Available')}</span>
    <span className={`picker-server-action ${ready ? '' : 'picker-server-action-invite'}`}>{ready ? (cs ? 'Otevřít dashboard' : 'Open dashboard') : (cs ? 'Přidat bota' : 'Add bot')}{ready ? <IconArrowLeft className="rotate-180" width={17} height={17} /> : <IconExternal width={16} height={16} />}</span>
  </>;
}
