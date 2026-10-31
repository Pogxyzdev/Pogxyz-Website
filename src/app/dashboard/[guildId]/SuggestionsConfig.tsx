'use client';
import { ResourceSelect } from '@/components/ResourceSelect';
import { useState, useTransition } from 'react';
import { saveSuggestionsAction, type FeatureResult } from './community-actions';
import { Section, SettingRow, SwitchRow, NumInput, ChipMultiSelect, SaveBar, StatusPill, Field } from './FeatureControls';
import { IconLightbulb, IconShield, IconSettings, IconMessage, IconChart, IconThumbUp } from '@/components/icons';
import type { SuggestionsConfig as SConfig, SuggestionItem, SuggestionStatus } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const DEFAULTS: SConfig = {
  enabled: false, channelId: null, reviewChannelId: null, archiveChannelId: null, managerRoleIds: [], blockedRoleIds: [],
  allowAnonymous: true, allowSelfVote: true, createThreads: true, convertMessages: false, dmAuthor: true,
  lockVotesOnDecision: true, requireReason: false, cooldownMinutes: 5, minLength: 10, maxLength: 1000,
};

const STATUS: Record<SuggestionStatus, { emoji: string; cs: string; en: string; color: string }> = {
  review: { emoji: '🕓', cs: 'Ke schválení', en: 'In review', color: '#94a3b8' },
  open: { emoji: '🗳️', cs: 'Hlasuje se', en: 'Voting', color: '#8b5cf6' },
  considering: { emoji: '🤔', cs: 'Zvažujeme', en: 'Considering', color: '#f59e0b' },
  approved: { emoji: '✅', cs: 'Schváleno', en: 'Approved', color: '#22c55e' },
  denied: { emoji: '❌', cs: 'Zamítnuto', en: 'Denied', color: '#ef4444' },
  implemented: { emoji: '🚀', cs: 'Hotovo', en: 'Implemented', color: '#06b6d4' },
};

const T = {
  cs: {
    title: 'Návrhy od komunity', sub: 'Členové posílají nápady příkazem /suggest, ostatní hlasují tlačítky a tým každý návrh schválí, zamítne nebo označí jako hotový.',
    master: 'Návrhy zapnuté', masterHint: 'Bez zapnutí bot příkaz /suggest odmítne.',
    channels: 'Kanály', channelsSub: 'Kam návrhy chodí a kde je tým vyřizuje.',
    channel: 'Veřejný kanál návrhů', channelHint: 'Sem bot posílá návrhy s hlasováním.',
    review: 'Schvalovací fronta (volitelné)', reviewHint: 'Když vybereš kanál, nové návrhy nejdřív uvidí jen tým a zveřejní je jedním klikem.',
    archive: 'Archiv rozhodnutých (volitelné)', archiveHint: 'Kopie schválených, zamítnutých a hotových návrhů.',
    pick: '— vyber kanál —', none: '— žádný —',
    voting: 'Hlasování a diskuse', votingSub: 'Jak se o návrzích hlasuje a diskutuje.',
    threads: 'Vlákno k diskusi', threadsHint: 'Ke každému návrhu bot založí vlákno; po rozhodnutí ho zamkne.',
    selfVote: 'Hlas pro vlastní návrh', selfVoteHint: 'Autor může hlasovat i pro svůj návrh.',
    lock: 'Uzavřít hlasování po rozhodnutí', lockHint: 'Schválené, zamítnuté a hotové návrhy už nejde hlasovat.',
    anon: 'Anonymní návrhy', anonHint: 'Člen může skrýt své jméno (tým autora ve schvalovací frontě vidí).',
    convert: 'Převádět zprávy na návrhy', convertHint: 'Běžná zpráva v kanálu návrhů se automaticky změní na návrh. Tým může psát poznámky začínající „!“.',
    team: 'Tým a pravidla', teamSub: 'Kdo rozhoduje a jaká platí omezení.',
    managers: 'Role, které rozhodují', managersHint: 'Vždy mohou i lidé s oprávněním Spravovat server.',
    blocked: 'Role bez přístupu k návrhům', blockedHint: 'Držitelé těchto rolí nemohou posílat návrhy.',
    reason: 'Vyžadovat odůvodnění', reasonHint: 'Při schválení či zamítnutí musí tým napsat proč.',
    dm: 'Zpráva autorovi', dmHint: 'Autor dostane do DM výsledek i s odůvodněním.',
    cooldown: 'Pauza mezi návrhy', cooldownHint: 'Ochrana proti spamu (0 = bez omezení). Tým limit nemá.',
    minLen: 'Minimální délka', maxLen: 'Maximální délka', lenHint: 'Počet znaků textu návrhu.',
    noChannels: 'Žádné textové kanály.', noRoles: 'Žádné role.',
    activity: 'Aktivita', activitySub: 'Posledních 20 návrhů na serveru.',
    empty: 'Zatím žádné návrhy', emptyHint: 'Až někdo pošle /suggest, objeví se tady.',
    total: 'Celkem návrhů', anonymous: 'Anonymní',
    preview: 'Náhled na Discordu', previewSample: 'Přidejte kanál s memy a týdenní soutěž o nejlepší meme. 🎨',
    save: 'Uložit návrhy', saving: 'Ukládám…', on: 'Zapnuto', off: 'Vypnuto', min: 'min',
  },
  en: {
    title: 'Community suggestions', sub: 'Members share ideas with /suggest, others vote with buttons and your team approves, denies or marks each one as done.',
    master: 'Suggestions enabled', masterHint: 'When off, the bot rejects /suggest.',
    channels: 'Channels', channelsSub: 'Where suggestions go and where your team handles them.',
    channel: 'Public suggestion channel', channelHint: 'The bot posts suggestions with voting here.',
    review: 'Review queue (optional)', reviewHint: 'When set, new suggestions are visible to the team first and go live with one click.',
    archive: 'Decision archive (optional)', archiveHint: 'A copy of approved, denied and implemented suggestions.',
    pick: '— pick a channel —', none: '— none —',
    voting: 'Voting & discussion', votingSub: 'How members vote and discuss.',
    threads: 'Discussion thread', threadsHint: 'Each suggestion gets a thread, locked after a decision.',
    selfVote: 'Vote on own suggestion', selfVoteHint: 'Authors may vote on their own suggestion.',
    lock: 'Close voting after decision', lockHint: 'Approved, denied and implemented suggestions can no longer be voted on.',
    anon: 'Anonymous suggestions', anonHint: 'Members may hide their name (the team still sees it in the review queue).',
    convert: 'Turn messages into suggestions', convertHint: 'A regular message in the suggestion channel becomes a suggestion. The team can post notes starting with “!”.',
    team: 'Team & rules', teamSub: 'Who decides and which limits apply.',
    managers: 'Roles that decide', managersHint: 'People with Manage Server can always decide.',
    blocked: 'Roles without access', blockedHint: 'Holders of these roles cannot submit suggestions.',
    reason: 'Require a reason', reasonHint: 'The team must explain approvals and denials.',
    dm: 'Message the author', dmHint: 'The author receives the outcome and reason via DM.',
    cooldown: 'Cooldown between suggestions', cooldownHint: 'Spam protection (0 = no limit). The team is exempt.',
    minLen: 'Minimum length', maxLen: 'Maximum length', lenHint: 'Characters in the suggestion text.',
    noChannels: 'No text channels.', noRoles: 'No roles.',
    activity: 'Activity', activitySub: 'The last 20 suggestions on this server.',
    empty: 'No suggestions yet', emptyHint: 'Once someone uses /suggest, it shows up here.',
    total: 'Total suggestions', anonymous: 'Anonymous',
    preview: 'Discord preview', previewSample: 'Add a memes channel and a weekly best-meme contest. 🎨',
    save: 'Save suggestions', saving: 'Saving…', on: 'On', off: 'Off', min: 'min',
  },
} as const;

type Channel = { id: string; name: string };
type Role = { id: string; name: string };

export function SuggestionsConfig({ guildId, initial, textChannels, roles, lang, overview, botName, botAvatar }: {
  guildId: string;
  initial: SConfig | undefined;
  textChannels: Channel[];
  roles: Role[];
  lang: Locale;
  overview: { total: number; items: SuggestionItem[]; byStatus: Record<SuggestionStatus, number> };
  botName: string;
  botAvatar: string | null;
}) {
  const t = T[lang];
  const [cfg, setCfg] = useState<SConfig>({ ...DEFAULTS, ...(initial ?? {}) });
  const [status, setStatus] = useState<FeatureResult | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<SConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const save = () => startTransition(async () => setStatus(await saveSuggestionsAction(guildId, cfg)));
  const channelName = (id: string | null) => textChannels.find((c) => c.id === id)?.name;
  const date = (ms: number) => new Date(ms).toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-GB', { day: 'numeric', month: 'short' });

  return (
    <div className="space-y-5">
      <Section icon={<IconLightbulb width={18} height={18} />} title={t.title} description={t.sub} tone="accent"
        actions={<StatusPill on={cfg.enabled}>{cfg.enabled ? t.on : t.off}</StatusPill>}>
        <SwitchRow title={t.master} description={t.masterHint} on={cfg.enabled} onChange={(v) => set({ enabled: v })} />
      </Section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Section icon={<IconMessage width={18} height={18} />} title={t.channels} description={t.channelsSub}>
            <SettingRow title={t.channel} description={t.channelHint} control={<ResourceSelect value={cfg.channelId ?? ''} onChange={(v) => set({ channelId: v || null })} options={textChannels} label={t.channel} placeholder={t.pick} prefix="#" />} />
            <SettingRow title={t.review} description={t.reviewHint} control={<ResourceSelect value={cfg.reviewChannelId ?? ''} onChange={(v) => set({ reviewChannelId: v || null })} options={textChannels} label={t.review} placeholder={t.none} prefix="#" />} />
            <SettingRow title={t.archive} description={t.archiveHint} control={<ResourceSelect value={cfg.archiveChannelId ?? ''} onChange={(v) => set({ archiveChannelId: v || null })} options={textChannels} label={t.archive} placeholder={t.none} prefix="#" />} />
          </Section>

          <Section icon={<IconThumbUp width={18} height={18} />} title={t.voting} description={t.votingSub}>
            <SwitchRow title={t.threads} description={t.threadsHint} on={cfg.createThreads} onChange={(v) => set({ createThreads: v })} />
            <SwitchRow title={t.lock} description={t.lockHint} on={cfg.lockVotesOnDecision} onChange={(v) => set({ lockVotesOnDecision: v })} />
            <SwitchRow title={t.selfVote} description={t.selfVoteHint} on={cfg.allowSelfVote} onChange={(v) => set({ allowSelfVote: v })} />
            <SwitchRow title={t.anon} description={t.anonHint} on={cfg.allowAnonymous} onChange={(v) => set({ allowAnonymous: v })} />
            <SwitchRow title={t.convert} description={t.convertHint} on={cfg.convertMessages} onChange={(v) => set({ convertMessages: v })} />
          </Section>

          <Section icon={<IconShield width={18} height={18} />} title={t.team} description={t.teamSub}>
            <SettingRow stacked title={t.managers} description={t.managersHint}>
              <ChipMultiSelect options={roles} selected={cfg.managerRoleIds} onChange={(v) => set({ managerRoleIds: v })} empty={t.noRoles} prefix="@" />
            </SettingRow>
            <SettingRow stacked title={t.blocked} description={t.blockedHint}>
              <ChipMultiSelect options={roles} selected={cfg.blockedRoleIds} onChange={(v) => set({ blockedRoleIds: v })} empty={t.noRoles} prefix="@" />
            </SettingRow>
            <SwitchRow title={t.reason} description={t.reasonHint} on={cfg.requireReason} onChange={(v) => set({ requireReason: v })} />
            <SwitchRow title={t.dm} description={t.dmHint} on={cfg.dmAuthor} onChange={(v) => set({ dmAuthor: v })} />
            <SettingRow title={t.cooldown} description={t.cooldownHint} control={<NumInput value={cfg.cooldownMinutes} onChange={(v) => set({ cooldownMinutes: v })} min={0} max={1440} step={5} suffix={t.min} label={t.cooldown} />} />
            <SettingRow stacked title={`${t.minLen} / ${t.maxLen}`} description={t.lenHint}>
              <div className="flex flex-wrap gap-4">
                <Field label={t.minLen}><NumInput value={cfg.minLength} onChange={(v) => set({ minLength: v })} min={1} max={500} step={5} label={t.minLen} /></Field>
                <Field label={t.maxLen}><NumInput value={cfg.maxLength} onChange={(v) => set({ maxLength: v })} min={20} max={2000} step={50} label={t.maxLen} /></Field>
              </div>
            </SettingRow>
          </Section>
        </div>

        <div className="space-y-5">
          <Section icon={<IconSettings width={18} height={18} />} title={t.preview}>
            <div className="discord-mock">
              <div className="discord-mock-head">
                {botAvatar ? <img src={botAvatar} alt="" width={36} height={36} className="discord-mock-avatar" /> : <span className="discord-mock-avatar" />}
                <div><strong>{botName}</strong><span className="discord-mock-app">APP</span><span className="discord-mock-time">{lang === 'cs' ? 'Dnes' : 'Today'}</span></div>
              </div>
              <div className="discord-mock-embed" style={{ borderLeftColor: STATUS.open.color }}>
                <div className="discord-mock-author">{cfg.allowAnonymous ? t.anonymous : 'pogfan'}</div>
                <div className="discord-mock-title">🗳️ {lang === 'cs' ? 'Návrh' : 'Suggestion'} #42</div>
                <p>{t.previewSample}</p>
                <div className="discord-mock-field"><b>{lang === 'cs' ? 'Hlasování' : 'Votes'}</b><span>▰▰▰▰▰▰▰▱▱▱ <b>70 %</b></span><span>👍 <b>14</b> · 👎 <b>6</b></span></div>
                <div className="discord-mock-field"><b>{lang === 'cs' ? 'Stav' : 'Status'}</b><span>🗳️ {lang === 'cs' ? 'Otevřeno hlasování' : 'Open for voting'}</span></div>
                <div className="discord-mock-foot">{channelName(cfg.channelId) ? `#${channelName(cfg.channelId)}` : 'Pogxyz'} · {lang === 'cs' ? 'návrhy' : 'suggestions'}</div>
              </div>
              <div className="discord-mock-buttons">
                <span className="is-success">👍 14</span><span className="is-danger">👎 6</span><span>⚙️ {lang === 'cs' ? 'Spravovat' : 'Manage'}</span>
              </div>
              {cfg.createThreads && <div className="discord-mock-thread">🧵 {lang === 'cs' ? 'Návrh #42 · Přidejte kanál s memy…' : 'Suggestion #42 · Add a memes channel…'}</div>}
            </div>
          </Section>

          <Section icon={<IconChart width={18} height={18} />} title={t.activity} description={t.activitySub}>
            <div className="pog-kpis mt-3">
              <div className="pog-kpi"><div className="pog-kpi-value">{overview.total}</div><div className="pog-kpi-label">{t.total}</div></div>
              {(['open', 'approved', 'implemented'] as SuggestionStatus[]).map((s) => (
                <div className="pog-kpi" key={s}><div className="pog-kpi-value">{overview.byStatus[s]}</div><div className="pog-kpi-label">{STATUS[s].emoji} {STATUS[s][lang]}</div></div>
              ))}
            </div>
            {overview.items.length === 0 ? (
              <div className="pog-empty"><span className="text-2xl" aria-hidden>💡</span><strong>{t.empty}</strong><span>{t.emptyHint}</span></div>
            ) : (
              <div className="pog-list mt-2">
                {overview.items.map((item) => {
                  const total = item.up + item.down;
                  const pct = total ? Math.round((item.up / total) * 100) : 0;
                  const href = item.messageId ? `https://discord.com/channels/${guildId}/${item.channelId}/${item.messageId}` : null;
                  return (
                    <div className="pog-list-row" key={item.n}>
                      <span className="suggestion-num">#{item.n}</span>
                      <div className="min-w-0">
                        <p className="suggestion-text">{href ? <a href={href} target="_blank" rel="noopener noreferrer">{item.content}</a> : item.content}</p>
                        <div className="suggestion-meta">
                          <span className="suggestion-status" style={{ color: STATUS[item.status].color, borderColor: `${STATUS[item.status].color}55` }}>{STATUS[item.status].emoji} {STATUS[item.status][lang]}</span>
                          <span>{item.anonymous ? t.anonymous : item.authorTag ?? '—'}</span>
                          <span>{date(item.createdAt)}</span>
                        </div>
                      </div>
                      <div className="suggestion-votes" title={`${pct} %`}>
                        <span>👍 {item.up}</span><span>👎 {item.down}</span>
                        <div className="suggestion-bar"><i style={{ width: `${pct}%` }} /></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </div>
      </div>

      <SaveBar onDiscard={(value) => { setCfg(value); setStatus(null); }} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
