import {VerificationConfig} from './VerificationConfig';
import { LoaConfig } from './LoaConfig';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getManageableGuilds } from '@/lib/access';
import { getGuildChannels, getGuildRoles, getBotInfo, getBotCommands, iconUrl } from '@/lib/discord';
import {
  getGuildConfig, getGuildStats, getBotStatus, getModStats, getServerStats,
  isEventsBotOnGuild, getEventsEco, getEventsGuildSettings, getEventsAchievements,
  getSeasonalConfig, getSeasonalAvailability, getActivityStats,
  type ModAction,
} from '@/lib/redis';
import { BarChart, DonutChart, AreaChart, GrowthBars, HourBars, TopChannels } from '@/components/Charts';
import { site } from '@/lib/site';
import { DICT } from '@/lib/i18n';
import { getLocale } from '@/lib/i18n-server';
import { Reveal } from '@/components/Reveal';
import { CountUp } from '@/components/CountUp';
import { PogCat } from '@/components/PogCat';
import {
  IconChart, IconSettings, IconClock, IconUserPlus, IconAlert, IconTicket,
  IconMessage, IconTag, IconUsers, IconShield, IconZap, IconSparkles,
} from '@/components/icons';
import { SettingsForm } from './SettingsForm';
import { TicketBuilder } from './TicketBuilder';
import { AutomodConfig } from './AutomodConfig';
import { AntiRaidConfig } from './AntiRaidConfig';
import { LevelingConfig } from './LevelingConfig';
import { StarboardConfig } from './StarboardConfig';
import { EventsConfig } from './EventsConfig';
import { Onboarding } from './Onboarding';
import { EventsGeneral } from './EventsGeneral';
import { SeasonalEvents } from './SeasonalEvents';
import { TempVoiceConfig } from './TempVoiceConfig';
import { CommandManager } from './CommandManager';
import { UtilitySettings } from './UtilitySettings';
import { DashboardGuides } from '@/components/DashboardGuides';
import { ModuleOverview } from './ModuleOverview';
import { SetupProgress } from './SetupProgress';
import { IconVideo, IconBook } from '@/components/icons';
import { YouTubeSettings } from './YouTubeSettings';
import { getYouTubeHealth } from '@/lib/youtube-store';
import { EmbedBuilder } from './EmbedBuilder';
import { QodBoostConfig } from './QodBoostConfig';
import { MusicSettings } from './MusicSettings';
import { StaffShiftsSettings } from './StaffShiftsSettings';
import { GuildShell, type ShellPanel } from './GuildShell';
import type { TicketsConfig } from '@/lib/redis';
import { getSuggestionsOverview, getInviteLeaderboard } from '@/lib/redis';
import { getUserProfiles } from '@/lib/discord';
import { SuggestionsConfig } from './SuggestionsConfig';
import { InvitesConfig } from './InvitesConfig';
import { WelcomeCardConfig } from './WelcomeCardConfig';
import { IconLightbulb, IconMail } from '@/components/icons';

export const metadata: Metadata = { title: 'Dashboard — Pogxyz' };
export const dynamic = 'force-dynamic';

const ACTION_LABELS: Record<string, { cs: string; en: string }> = {
  BAN: { cs: 'Zablokování', en: 'Ban' },
  KICK: { cs: 'Vyhození', en: 'Kick' },
  RAID: { cs: 'Detekce nájezdu', en: 'Raid detection' },
  UNBAN: { cs: 'Odblokování', en: 'Unban' },
  MUTE: { cs: 'Ztlumení', en: 'Mute' },
  UNMUTE: { cs: 'Zrušení ztlumení', en: 'Unmute' },
  WARN: { cs: 'Upozornění', en: 'Warning' },
  CLEARWARNS: { cs: 'Smazání upozornění', en: 'Clear warnings' },
  CLEAR: { cs: 'Smazání zpráv', en: 'Purge messages' },
};

export default async function GuildPage({ params: paramsPromise }: { params: Promise<{ guildId: string }> }) {
  const params = await paramsPromise;
  const lang = await getLocale();
  const t = DICT[lang].dash;

  const data = await getManageableGuilds();
  if (!data) redirect('/dashboard');

  const { withBot, withoutBot } = data;
  const guild = withBot.find((g) => g.id === params.guildId);

  if (!guild) {
    const known = withoutBot.find((g) => g.id === params.guildId);
    return (
      <main className="grid min-h-screen place-items-center px-5 text-center">
        <div className="card max-w-md">
          <div className="text-4xl">{known ? '🤖' : '⛔'}</div>
          <h1 className="mt-4 text-xl font-bold text-white">{known ? t.botMissingT : t.forbiddenT}</h1>
          <p className="mt-2 text-sm text-slate-400">{known ? t.botMissingSub : t.forbiddenSub}</p>
          {known && (
            <a href={`${site.botInvite}&guild_id=${params.guildId}`} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
              {t.add}
            </a>
          )}
          <Link href="/dashboard" className="mt-4 block text-sm text-slate-400 transition-colors hover:text-white">{t.backServers}</Link>
        </div>
      </main>
    );
  }

  const [bot, config, stats, channels, roles, botStatus, modStats, serverStats, botCommands] = await Promise.all([
    getBotInfo(),
    getGuildConfig(guild.id),
    getGuildStats(guild.id),
    getGuildChannels(guild.id),
    getGuildRoles(guild.id),
    getBotStatus(),
    getModStats(guild.id),
    getServerStats(guild.id),
    getBotCommands(lang),
  ]);
  const [activityStats, suggestionsOverview, inviteBoard] = await Promise.all([
    getActivityStats(guild.id),
    getSuggestionsOverview(guild.id),
    getInviteLeaderboard(guild.id),
  ]);
  const inviteProfiles = await getUserProfiles(inviteBoard.map((r) => r.id));
  const inviteRows = inviteBoard.map((r) => ({ ...r, name: inviteProfiles[r.id]?.name ?? r.id, avatar: inviteProfiles[r.id]?.avatar ?? 'https://cdn.discordapp.com/embed/avatars/0.png' }));
  const youtubeHealth = await getYouTubeHealth(guild.id, config?.youtube);
  // Bot je „online", když heartbeat dorazil za posledních 90 s.
  const botOnline = !!botStatus && Date.now() - botStatus.ts < 90_000 && !botStatus.maintenance;

  // Komunitní moduly hlavního bota na serveru.
  const eventsPresent = await isEventsBotOnGuild(guild.id);
  const [eventsEco, eventsGw, eventsAch, seasonalCfg, seasonalAvail] = eventsPresent
    ? await Promise.all([getEventsEco(guild.id), getEventsGuildSettings(guild.id), getEventsAchievements(guild.id), getSeasonalConfig(guild.id), getSeasonalAvailability()])
    : [null, null, null, null, null];

  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5).sort((a, b) => a.position - b.position);
  const voiceChannels = channels.filter((c) => c.type === 2).sort((a, b) => a.position - b.position);
  const categories = channels.filter((c) => c.type === 4).sort((a, b) => a.position - b.position);
  const shellGuilds = withBot.map((g) => ({ id: g.id, name: g.name, icon: g.icon }));

  const header = (
    <Reveal>
      <div className="dashboard-server-context">
        <div className="dashboard-server-identity">
          <Image src={iconUrl(guild.id, guild.icon, 128)} alt="" width={52} height={52} className="dashboard-server-avatar" unoptimized />
          <div className="min-w-0">
            <p className="dashboard-server-overline">{lang === 'cs' ? 'Spravuješ server' : 'Managing server'}</p>
            <strong className="dashboard-server-name">{guild.name}</strong>
          </div>
        </div>
        <div className="dashboard-server-meta">
          <span className={`dashboard-server-status ${botOnline ? 'is-online' : botStatus?.maintenance ? 'is-maintenance' : 'is-offline'}`}>
            <span className="dashboard-server-status-dot" aria-hidden />
            {botOnline ? (lang === 'cs' ? 'Bot je online' : 'Bot is online') : botStatus?.maintenance ? (lang === 'cs' ? 'Probíhá údržba' : 'Maintenance in progress') : (lang === 'cs' ? 'Bot je offline' : 'Bot is offline')}
            {botOnline && typeof botStatus?.ping === 'number' && <span className="dashboard-server-ping">· {botStatus.ping} ms</span>}
          </span>
          {typeof guild.approximate_member_count === 'number' && (
            <span className="dashboard-server-members"><IconUsers width={17} height={17} aria-hidden />~{guild.approximate_member_count.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')} {lang === 'cs' ? 'členů' : 'members'}</span>
          )}
        </div>
      </div>
    </Reveal>
  );

  const overviewNode = (
    <div className="space-y-6">
      <SetupProgress lang={lang} config={config} />
      <ModuleOverview lang={lang} config={config}/>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard icon={<IconAlert width={20} height={20} />} label={t.warnings} value={stats.warnings} tone="text-amber-300 bg-amber-500/15 ring-amber-400/25" />
        <StatCard icon={<IconTicket width={20} height={20} />} label={t.openTickets} value={stats.openTickets} tone="text-emerald-300 bg-emerald-500/15 ring-emerald-400/25" />
        <StatCard icon={<IconTicket width={20} height={20} />} label={t.totalTickets} value={stats.totalTickets} tone="text-sky-300 bg-sky-500/15 ring-sky-400/25" />
        <StatCard icon={<IconMessage width={20} height={20} />} label={lang === 'cs' ? 'Kanálů' : 'Channels'} value={channels.length} tone="text-brand-300 bg-brand-500/15 ring-brand-400/25" />
        <StatCard icon={<IconTag width={20} height={20} />} label={lang === 'cs' ? 'Rolí' : 'Roles'} value={roles.length} tone="text-fuchsia-300 bg-fuchsia-500/15 ring-fuchsia-400/25" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <IconChart width={16} height={16} className="text-brand-300" aria-hidden />
              {lang === 'cs' ? 'Moderační aktivita' : 'Moderation activity'}
            </h3>
            <span className="text-xs text-slate-500">{lang === 'cs' ? 'posledních 14 dní' : 'last 14 days'}</span>
          </div>
          <div className="mt-5">
            <BarChart data={modStats.byDay} lang={lang} />
          </div>
        </div>
        <div className="card lg:col-span-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <IconTag width={16} height={16} className="text-fuchsia-300" aria-hidden />
            {lang === 'cs' ? 'Rozložení akcí' : 'Action breakdown'}
          </h3>
          <div className="mt-5">
            <DonutChart data={modStats.byType} total={modStats.total} lang={lang} />
          </div>
        </div>
      </div>
    </div>
  );

  const actionsNode = (
    <div className="card max-w-2xl">
      <h2 className="flex items-center gap-2.5 text-lg font-semibold text-white">
        <IconClock width={18} height={18} className="text-brand-300" aria-hidden />
        {t.recent}
      </h2>
      {stats.recentActions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <PogCat className="h-28 w-28 opacity-90" />
          <p className="text-sm text-slate-500">{t.noActions}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {stats.recentActions.map((a: ModAction) => (
            <li key={a.id} className="border-b border-white/5 pb-3 last:border-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">{ACTION_LABELS[a.type]?.[lang] ?? a.type}</span>
                <span className="text-xs text-slate-500">{new Date(a.createdAt).toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}</span>
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-400">
                {a.targetTag ? `${a.targetTag} • ` : ''}
                {a.reason ?? '—'}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const statsNode = (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon={<IconUsers width={20} height={20} />} label={lang === 'cs' ? 'Čistý růst (14 d)' : 'Net growth (14d)'} value={serverStats.netGrowth} tone={serverStats.netGrowth >= 0 ? 'text-emerald-300 bg-emerald-500/15 ring-emerald-400/25' : 'text-rose-300 bg-rose-500/15 ring-rose-400/25'} />
        <StatCard icon={<IconUserPlus width={20} height={20} />} label={lang === 'cs' ? 'Příchody (14 d)' : 'Joins (14d)'} value={serverStats.totalJoins} tone="text-emerald-300 bg-emerald-500/15 ring-emerald-400/25" />
        <StatCard icon={<IconAlert width={20} height={20} />} label={lang === 'cs' ? 'Odchody (14 d)' : 'Leaves (14d)'} value={serverStats.totalLeaves} tone="text-rose-300 bg-rose-500/15 ring-rose-400/25" />
        <StatCard icon={<IconMessage width={20} height={20} />} label={lang === 'cs' ? 'Zpráv (14 d)' : 'Messages (14d)'} value={serverStats.totalMessages} tone="text-sky-300 bg-sky-500/15 ring-sky-400/25" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconUsers width={16} height={16} className="text-brand-300" aria-hidden />{lang === 'cs' ? 'Vývoj počtu členů' : 'Member growth'}</h3>
            <span className="text-xs text-slate-500">{lang === 'cs' ? 'posledních 14 dní' : 'last 14 days'}</span>
          </div>
          <div className="mt-5"><AreaChart values={serverStats.members} lang={lang} /></div>
        </div>
        <div className="card lg:col-span-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconUserPlus width={16} height={16} className="text-emerald-300" aria-hidden />{lang === 'cs' ? 'Příchody vs odchody' : 'Joins vs leaves'}</h3>
          <div className="mt-5"><GrowthBars days={serverStats.days} joins={serverStats.joins} leaves={serverStats.leaves} lang={lang} /></div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconMessage width={16} height={16} className="text-sky-300" aria-hidden />{lang === 'cs' ? 'Aktivita v chatu' : 'Chat activity'}</h3>
          <span className="text-xs text-slate-500">{lang === 'cs' ? 'zpráv za den' : 'messages per day'}</span>
        </div>
        <div className="mt-5"><BarChart data={serverStats.days.map((d, i) => ({ date: d, total: serverStats.messages[i] }))} lang={lang} /></div>
      </div>

      {/* Rozšířené statistiky — voice aktivita, hodiny dne, top kanály */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <IconZap width={16} height={16} className="text-accent-300" aria-hidden />
              {lang === 'cs' ? 'Hlasová aktivita' : 'Voice activity'}
            </h3>
            <span className="text-xs text-slate-500">{lang === 'cs' ? 'člověko-minut ve voice za den' : 'people-minutes in voice per day'}</span>
          </div>
          <div className="mt-5">
            <BarChart data={serverStats.days.map((d, i) => ({ date: d, total: activityStats.voiceMinutes[i] ?? 0 }))} lang={lang} />
          </div>
        </div>
        <div className="card lg:col-span-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <IconClock width={16} height={16} className="text-brand-300" aria-hidden />
            {lang === 'cs' ? 'Aktivita podle hodin' : 'Activity by hour'}
          </h3>
          <div className="mt-5"><HourBars valuesUtc={activityStats.hoursUtc} lang={lang} /></div>
        </div>
      </div>

      <div className="card max-w-2xl">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <IconMessage width={16} height={16} className="text-fuchsia-300" aria-hidden />
            {lang === 'cs' ? 'Nejaktivnější kanály' : 'Most active channels'}
          </h3>
          <span className="text-xs text-slate-500">{lang === 'cs' ? 'posledních 14 dní' : 'last 14 days'}</span>
        </div>
        <div className="mt-5">
          <TopChannels
            items={activityStats.topChannels.map((c) => {
              const ch = channels.find((x) => x.id === c.id);
              return { name: ch ? `#${ch.name}` : `#${c.id.slice(-6)}`, count: c.count };
            })}
            lang={lang}
          />
        </div>
      </div>
    </div>
  );

  const formProps = {
    guildId: guild.id,
    config,
    textChannels,
    categories,
    roles,
    lang,
    guildName: guild.name,
    botAvatar: bot?.avatar ?? null,
  };

  const panels: ShellPanel[] = [
    { id: 'prehled', icon: <IconChart width={17} height={17} />, label: t.overview, node: overviewNode },
    {id:'loa',icon:<IconClock width={17} height={17}/>,label:lang === 'cs' ? 'Volno týmu' : 'Staff leave',node:<LoaConfig guildId={guild.id} initial={config?.loa} roles={roles} channels={textChannels} lang={lang}/>},
    {id:'staff-shifts',icon:<IconUsers width={17} height={17}/>,label:lang==='cs'?'Staff v chatu':'Staff in chat',node:<StaffShiftsSettings guildId={guild.id} initial={config?.staffShifts} channels={textChannels} roles={roles} lang={lang}/>},
    {id:'youtube',icon:<IconVideo width={17} height={17}/>,label:'YouTube',node:<YouTubeSettings guildId={guild.id} initial={config?.youtube} channels={textChannels} roles={roles} lang={lang} health={youtubeHealth}/>},
    {id:'music',icon:<IconSparkles width={17} height={17}/>,label:lang==='cs'?'Hudba':'Music',node:<MusicSettings guildId={guild.id} initial={config?.music} channels={textChannels} roles={roles} lang={lang}/>},
    {id:'qod-boost',icon:<IconSparkles width={17} height={17}/>,label:lang==='cs'?'Otázka dne a boosty':'QOD & boosts',node:<QodBoostConfig guildId={guild.id} initialQod={config?.qod} initialBoost={config?.boostAnnouncement} channels={textChannels} lang={lang}/>},
    {id:'navody',icon:<IconBook width={17} height={17}/>,label:lang==='cs'?'Návody':'Guides',node:<DashboardGuides lang={lang} enableYouTube enableAdvancedAutomod/>},
    { id: 'statistiky', icon: <IconUsers width={17} height={17} />, label: lang === 'cs' ? 'Statistiky' : 'Statistics', node: statsNode },
    {
      id: 'nastaveni',
      icon: <IconSettings width={17} height={17} />,
      label: t.settings,
      node: (
        <div className="max-w-3xl">
          <SettingsForm {...formProps} mode="core" />
        </div>
      ),
    },
    {
      id: 'tickety',
      icon: <IconTicket width={17} height={17} />,
      label: t.ticketsTab,
      node: (
        <div className="max-w-4xl">
          <TicketBuilder
            guildId={guild.id}
            initial={buildInitialTickets(config, lang)}
            textChannels={textChannels}
            categories={categories}
            roles={roles}
            lang={lang}
            botAvatar={bot?.avatar ?? null}
          />
        </div>
      ),
    },
    {
      id: 'automod',
      icon: <IconShield width={17} height={17} />,
      label: 'Automod',
      node: (
        <div className="max-w-4xl">
          <AutomodConfig guildId={guild.id} initial={config?.automod} roles={roles} textChannels={textChannels} lang={lang} />
        </div>
      ),
    },
    {
      id: 'anti-raid',
      icon: <IconAlert width={17} height={17} />,
      label: lang === 'cs' ? 'Ochrana proti nájezdům' : 'Anti-raid',
      node: (
        <div className="max-w-4xl">
          <AntiRaidConfig guildId={guild.id} initial={config?.antiRaid} textChannels={textChannels} lang={lang} />
        </div>
      ),
    },
    {
      id: 'leveling',
      icon: <IconZap width={17} height={17} />,
      label: lang === 'cs' ? 'Úrovně' : 'Leveling',
      node: (
        <div className="max-w-4xl">
          <LevelingConfig guildId={guild.id} initial={config?.leveling} roles={roles} textChannels={textChannels} lang={lang} />
        </div>
      ),
    },
    {
      id: 'voice',
      icon: <IconMessage width={17} height={17} />,
      label: lang === 'cs' ? 'Voice kanály' : 'Voice channels',
      node: (
        <div className="max-w-4xl">
          <TempVoiceConfig
            guildId={guild.id}
            initial={config?.tempVoice}
            voiceChannels={voiceChannels.map((c) => ({ id: c.id, name: c.name }))}
            categories={categories.map((c) => ({ id: c.id, name: c.name }))}
            lang={lang}
          />
        </div>
      ),
    },
    {
      id: 'prikazy',
      icon: <IconZap width={17} height={17} />,
      label: lang === 'cs' ? 'Příkazy' : 'Commands',
      node: (
        <div className="max-w-4xl">
          <UtilitySettings guildId={guild.id} initial={config?.utilities} lang={lang} />
          <div className="mt-6" />
          <CommandManager
            guildId={guild.id}
            commands={botCommands}
            initial={config?.commands}
            roles={roles.map((r) => ({ id: r.id, name: r.name }))}
            lang={lang}
          />
        </div>
      ),
    },
    {
      id: 'embedy',
      icon: <IconMessage width={17} height={17} />,
      label: lang === 'cs' ? 'Embedy' : 'Embeds',
      node: (
        <div className="max-w-6xl">
          <EmbedBuilder
            guildId={guild.id}
            textChannels={textChannels.map((c) => ({ id: c.id, name: c.name }))}
            botName={bot?.username ?? 'Pogxyz'}
            botAvatar={bot?.avatar ?? null}
            lang={lang}
          />
        </div>
      ),
    },
    {
      id: 'starboard',
      icon: <IconChart width={17} height={17} />,
      label: lang === 'cs' ? 'Oblíbené zprávy' : 'Starboard',
      node: (
        <div className="max-w-4xl">
          <StarboardConfig guildId={guild.id} initial={config?.starboard} textChannels={textChannels} lang={lang} />
        </div>
      ),
    },
    {
      id: 'uvitani',
      icon: <IconUserPlus width={17} height={17} />,
      label: t.welcomeTab,
      node: (
        <div className="max-w-5xl space-y-6">
          <SettingsForm {...formProps} mode="welcome" />
          <WelcomeCardConfig guildId={guild.id} initial={config?.welcomeCard} lang={lang} guildName={guild.name} />
        </div>
      ),
    },
    {
      id: 'navrhy',
      icon: <IconLightbulb width={17} height={17} />,
      label: lang === 'cs' ? 'Návrhy' : 'Suggestions',
      node: (
        <div className="max-w-6xl">
          <SuggestionsConfig
            guildId={guild.id}
            initial={config?.suggestions}
            textChannels={textChannels.map((c) => ({ id: c.id, name: c.name }))}
            roles={roles.map((r) => ({ id: r.id, name: r.name }))}
            lang={lang}
            overview={suggestionsOverview}
            botName={bot?.username ?? 'Pogxyz'}
            botAvatar={bot?.avatar ?? null}
          />
        </div>
      ),
    },
    {
      id: 'pozvanky',
      icon: <IconMail width={17} height={17} />,
      label: lang === 'cs' ? 'Pozvánky' : 'Invites',
      node: (
        <div className="max-w-6xl">
          <InvitesConfig
            guildId={guild.id}
            initial={config?.invites}
            textChannels={textChannels.map((c) => ({ id: c.id, name: c.name }))}
            roles={roles.filter((r) => !r.managed).map((r) => ({ id: r.id, name: r.name }))}
            lang={lang}
            leaderboard={inviteRows}
          />
        </div>
      ),
    },
    {id:'overeni',icon:<IconShield width={17} height={17}/>,label:lang==='cs'?'Ověřování':'Verification',node:<VerificationConfig guildId={guild.id} initial={config?.verification} roles={roles} channels={textChannels} lang={lang}/>},
    { id: 'akce', icon: <IconClock width={17} height={17} />, label: t.actions, node: actionsNode },
  ];

  // Stav modulů pro tečky v bočním panelu (podle uloženého nastavení).
  const moduleOn: Record<string, boolean | undefined> = {
    automod: config?.automod?.enabled,
    'anti-raid': config?.antiRaid?.enabled,
    overeni: config?.verification?.enabled,
    tickety: config?.tickets?.enabled ?? config?.ticketsEnabled,
    leveling: config?.leveling?.enabled,
    voice: config?.tempVoice?.enabled,
    starboard: config?.starboard?.enabled,
    navrhy: config?.suggestions?.enabled,
    pozvanky: config?.invites?.enabled,
    uvitani: !!config?.welcomeChannelId,
    youtube: config?.youtube?.enabled,
    music: config?.music?.enabled,
    'qod-boost': !!(config?.qod?.enabled || config?.boostAnnouncement?.enabled),
    'staff-shifts': config?.staffShifts?.enabled,
    loa: (config?.loa as { enabled?: boolean } | undefined)?.enabled,
  };
  const panelsWithStatus: ShellPanel[] = panels.map((p) => (p.id in moduleOn ? { ...p, status: moduleOn[p.id] ? 'on' : 'off' } : p));

  // Komunitní moduly jsou součástí navigace hlavního bota.
  const eventsProps = eventsPresent && eventsEco
    ? { guildId: guild.id, eco: eventsEco, giveaway: eventsGw ?? {}, achievements: eventsAch, roles, textChannels, lang }
    : null;
  const eventsPanels: ShellPanel[] | null = eventsProps
    ? [
        { id: 'e-obecne', icon: <IconSettings width={17} height={17} />, label: lang === 'cs' ? 'Herní příkazy' : 'Game commands', node: <EventsGeneral guildId={guild.id} initialPrefix={eventsGw?.prefix ?? null} lang={lang} /> },
        {
          id: 'e-sezony',
          icon: <IconSparkles width={17} height={17} />,
          label: lang === 'cs' ? 'Eventy' : 'Events',
          node: (
            <div className="max-w-5xl">
              <SeasonalEvents
                guildId={guild.id}
                initial={seasonalCfg ?? { events: [] }}
                availability={seasonalAvail ?? { xmas: true, easter: true, halloween: true }}
                textChannels={textChannels.map((c) => ({ id: c.id, name: c.name }))}
                roles={roles.map((r) => ({ id: r.id, name: r.name }))}
                lang={lang}
              />
            </div>
          ),
        },
        { id: 'e-eco', icon: <IconChart width={17} height={17} />, label: lang === 'cs' ? 'Ekonomika' : 'Economy', node: <div className="max-w-5xl"><EventsConfig {...eventsProps} only="eco" /></div> },
        { id: 'e-gw', icon: <IconZap width={17} height={17} />, label: lang === 'cs' ? 'Giveawaye' : 'Giveaways', node: <div className="max-w-5xl"><EventsConfig {...eventsProps} only="gw" /></div> },
        { id: 'e-ach', icon: <IconShield width={17} height={17} />, label: lang === 'cs' ? 'Achievementy' : 'Achievements', node: <div className="max-w-5xl"><EventsConfig {...eventsProps} only="ach" /></div> },
      ]
    : null;

  return (
    <>
      {!config?.onboarded && (
        <Onboarding
          guildId={guild.id}
          lang={lang}
          guildName={guild.name}
          textChannels={textChannels.map((c) => ({ id: c.id, name: c.name }))}
          roles={roles.map((r) => ({ id: r.id, name: r.name }))}
        />
      )}
      <GuildShell
        user={{ name: data.session.user?.name, image: data.session.user?.image }}
        lang={lang}
        current={{ id: guild.id, name: guild.name, icon: guild.icon }}
        guilds={shellGuilds}
        botAvatar={bot?.avatar ?? null}
        header={header}
        panels={[...panelsWithStatus, ...(eventsPanels ?? [])]}
        botOnline={botOnline}
      />
    </>
  );
}

// Poskládá počáteční ticket konfiguraci pro builder — z nové struktury,
// jinak ze starých polí (ticketCategoryId atd.), ať legacy servery nepřijdou o nastavení.
function buildInitialTickets(config: Awaited<ReturnType<typeof getGuildConfig>>, lang: 'cs' | 'en'): TicketsConfig {
  const tk = config?.tickets;
  if (tk && (tk.types?.length || tk.panels?.length)) {
    return {
      enabled: tk.enabled ?? true,
      types: tk.types ?? [],
      panels: tk.panels ?? [],
      allowRename: tk.allowRename ?? false,
      closePermission: tk.closePermission ?? 'everyone',
      autoCloseHours: tk.autoCloseHours ?? 0,
      supportHours: tk.supportHours,
    };
  }
  const types: TicketsConfig['types'] = [];
  if (config?.ticketCategoryId && config?.ticketSupportRole) {
    types.push({
      id: 'default',
      name: lang === 'cs' ? 'Obecná podpora' : 'General support',
      emoji: '🎫',
      buttonStyle: 'primary',
      categoryId: config.ticketCategoryId,
      supportRoleId: config.ticketSupportRole,
      logChannelId: config.ticketLogChannelId ?? null,
      welcome: config.ticketWelcome ?? '',
      questions: [{ id: 'subject', label: lang === 'cs' ? 'S čím potřebuješ pomoct?' : 'What do you need help with?', style: 'paragraph', required: false, placeholder: '', max: 500 }],
    });
  }
  return { enabled: config?.ticketsEnabled !== false, types, panels: [] };
}

function StatCard({ icon, label, value, tone }: { icon: ReactNode; label: string; value: number; tone: string }) {
  return (
    <div className="card dashboard-metric-card">
      <div className={`dashboard-metric-icon grid place-items-center ring-1 ${tone}`}>{icon}</div>
      <div className="dashboard-metric-value tabular-nums text-white"><CountUp value={value} /></div>
      <div className="dashboard-metric-label">{label}</div>
    </div>
  );
}
