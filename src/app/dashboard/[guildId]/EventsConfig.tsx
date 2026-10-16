'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { saveEventsEcoAction, saveEventsGiveawayAction, saveEventsAchievementsAction, type FeatureResult } from './events-actions';
import { Toggle, Field, NumInput, ChipMultiSelect, SaveBar } from './FeatureControls';
import { toast } from '@/components/Toaster';
import type { EventsEcoConfig, EventsGuildSettings, EventsAchievementDef } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: {
    intro: 'Nastavení bota Pogxyz pro tento server. Změny se v botovi projeví do ~15 sekund.',
    eco: '💰 Ekonomika', ecoSub: 'Odměny, cooldowny a pravidla. Všechno má férové stropy, které hlídá i bot.',
    ecoOn: 'Ekonomika zapnutá',
    currency: 'Symbol měny', currencyName: 'Název měny (množné číslo)',
    start: 'Počáteční zůstatek', daily: 'Denní odměna', streak: 'Bonus za den série', weekly: 'Týdenní odměna',
    work: '🔨 Práce (min / max / cooldown min)', beg: '🥺 Žebrání (min / max / cooldown min)', bets: '🎰 Sázky (min / max)',
    rob: '🥷 Krádeže', robOn: 'Povolené', robChance: 'Šance %', robMax: 'Max % peněženky', robFine: 'Pokuta %', robCd: 'Cooldown min',
    drops: '💸 Drop eventy', dropsSub: 'Mince padající do aktivního chatu — první klik bere. Spustí se, jen když za poslední 2 minuty píše dost různých lidí.',
    dropsOn: 'Dropy zapnuté',
    dropAmount: 'Částka (min / max)', dropChance: 'Šance na drop %', dropActive: 'Min. pisatelů za 2 min', dropCd: 'Rozestup dropů (min)',
    dropChannels: 'Kanály pro dropy', dropChannelsHint: 'Prázdné = dropy můžou spadnout v jakémkoli kanálu.',
    gw: '🎉 Giveawaye', gwSub: 'Výchozí vzhled a role pro giveawaye na tomto serveru.',
    managerRole: 'Manažerská role', managerHint: 'Smí spravovat giveawaye i bez Manage Server.',
    color: 'Barva embedů (hex)', emoji: 'Emoji tlačítka',
    pingRole: 'Ping role při startu', logChannel: 'Log kanál', dmWinners: 'Posílat výhercům DM',
    bonus: 'Bonusové vstupy', bonusHint: 'Role s vstupy navíc (např. booster +2). Max 10 rolí.', bonusAdd: '+ Přidat roli', extra: 'navíc',
    eventGiveRoles: '💰 Role pro /give', eventGiveHint: 'Všechny zvolené role mohou přidávat eventovou měnu členům přes /give.', eventRemoveRoles: '🗑️ Role pro /remove', eventRemoveHint: 'Všechny zvolené role mohou eventovou měnu odebrat přes /remove.',
    ach: '🏆 Achievementy & denní questy', achSub: 'Uprav si vlastní sadu — metrika, cíl, odměna. „Vrátit výchozí" obnoví vestavěnou sadu.',
    achName: 'Název', achEmoji: 'Emoji', achMetric: 'Metrika', achTarget: 'Cíl', achReward: 'Odměna', achType: 'Typ',
    typeAch: '🏆 Achievement', typeDaily: '📜 Denní quest',
    addAch: '+ Přidat', resetAch: '↩️ Vrátit výchozí', confirmReset: 'Vrátit vestavěnou sadu achievementů? Změnu potom potvrď tlačítkem Uložit.',
    metrics: { works: '🔨 Odpracované směny', begs: '🥺 Úspěšná žebrání', dailies: '📅 Denní odměny', streakMax: '🔥 Nejdelší série', gamblePlays: '🎰 Odehrané sázky', gambleWins: '🍀 Vyhrané sázky', robWins: '🥷 Úspěšné krádeže', gwJoins: '🎟️ Vstupy do giveawayí', gwWins: '🏆 Výhry v giveawayích', drops: '⚡ Sebrané dropy', earned: '💰 Celkem vyděláno' },
    save: 'Uložit', saving: 'Ukládám…',
    pickRole: '— vyber roli —', pickChannel: '— vyber kanál —', off: '— vypnuto —',
    noRoles: 'Žádné role.', noChannels: 'Žádné kanály.',
  },
  en: {
    intro: 'Pogxyz settings for this server. The bot picks changes up within ~15 seconds.',
    eco: '💰 Economy', ecoSub: 'Rewards, cooldowns and rules. Everything has fair caps enforced by the bot too.',
    ecoOn: 'Economy enabled',
    currency: 'Currency symbol', currencyName: 'Currency name (plural)',
    start: 'Starting balance', daily: 'Daily reward', streak: 'Streak bonus per day', weekly: 'Weekly reward',
    work: '🔨 Work (min / max / cooldown min)', beg: '🥺 Begging (min / max / cooldown min)', bets: '🎰 Bets (min / max)',
    rob: '🥷 Robberies', robOn: 'Enabled', robChance: 'Chance %', robMax: 'Max % of wallet', robFine: 'Fine %', robCd: 'Cooldown min',
    drops: '💸 Drop events', dropsSub: 'Coins falling into an active chat — first click wins. Only triggers when enough different people wrote in the last 2 minutes.',
    dropsOn: 'Drops enabled',
    dropAmount: 'Amount (min / max)', dropChance: 'Drop chance %', dropActive: 'Min. writers per 2 min', dropCd: 'Drop spacing (min)',
    dropChannels: 'Drop channels', dropChannelsHint: 'Empty = drops can appear in any channel.',
    gw: '🎉 Giveaways', gwSub: 'Default look and roles for giveaways on this server.',
    managerRole: 'Manager role', managerHint: 'Can manage giveaways without Manage Server.',
    color: 'Embed color (hex)', emoji: 'Button emoji',
    pingRole: 'Ping role on start', logChannel: 'Log channel', dmWinners: 'DM the winners',
    bonus: 'Bonus entries', bonusHint: 'Roles with extra entries (e.g. booster +2). Max 10 roles.', bonusAdd: '+ Add role', extra: 'extra',
    eventGiveRoles: '💰 Roles for /give', eventGiveHint: 'All selected roles can add event currency to members with /give.', eventRemoveRoles: '🗑️ Roles for /remove', eventRemoveHint: 'All selected roles can remove event currency with /remove.',
    ach: '🏆 Achievements & daily quests', achSub: 'Build your own set — metric, target, reward. “Reset to defaults” restores the built-in set.',
    achName: 'Name', achEmoji: 'Emoji', achMetric: 'Metric', achTarget: 'Target', achReward: 'Reward', achType: 'Type',
    typeAch: '🏆 Achievement', typeDaily: '📜 Daily quest',
    addAch: '+ Add', resetAch: '↩️ Reset to defaults', confirmReset: 'Restore the built-in achievement set? Then confirm with Save.',
    metrics: { works: '🔨 Work shifts', begs: '🥺 Successful begs', dailies: '📅 Daily claims', streakMax: '🔥 Longest streak', gamblePlays: '🎰 Bets played', gambleWins: '🍀 Bets won', robWins: '🥷 Successful robberies', gwJoins: '🎟️ Giveaway entries', gwWins: '🏆 Giveaway wins', drops: '⚡ Drops claimed', earned: '💰 Total earned' },
    save: 'Save', saving: 'Saving…',
    pickRole: '— pick a role —', pickChannel: '— pick a channel —', off: '— off —',
    noRoles: 'No roles.', noChannels: 'No channels.',
  },
} as const;

const defaultAchievements = (lang:Locale): EventsAchievementDef[] => [
  { id: 'work10', name: lang==='en'?"Hard worker":"Dříč", emoji: '🔨', metric: 'works', target: 10, reward: 300, type: 'achievement' },
  { id: 'work100', name: lang==='en'?"Workaholic":"Workoholik", emoji: '🏗️', metric: 'works', target: 100, reward: 2500, type: 'achievement' },
  { id: 'streak7', name: lang==='en'?"Seven-day streak":"Týden v kuse", emoji: '🔥', metric: 'streakMax', target: 7, reward: 500, type: 'achievement' },
  { id: 'streak30', name: lang==='en'?"Iron will":"Železná vůle", emoji: '💪', metric: 'streakMax', target: 30, reward: 5000, type: 'achievement' },
  { id: 'gamble10', name: lang==='en'?"Lucky hand":"Šťastná ruka", emoji: '🍀', metric: 'gambleWins', target: 10, reward: 400, type: 'achievement' },
  { id: 'gamble100', name: lang==='en'?"Casino king":"Král kasina", emoji: '👑', metric: 'gambleWins', target: 100, reward: 4000, type: 'achievement' },
  { id: 'rob5', name: lang==='en'?"Street phantom":"Fantom ulice", emoji: '🥷', metric: 'robWins', target: 5, reward: 600, type: 'achievement' },
  { id: 'gwjoin5', name: lang==='en'?"Ticket collector":"Sběratel losů", emoji: '🎟️', metric: 'gwJoins', target: 5, reward: 200, type: 'achievement' },
  { id: 'gwwin1', name: lang==='en'?"Winner!":"Vítěz!", emoji: '🏆', metric: 'gwWins', target: 1, reward: 500, type: 'achievement' },
  { id: 'drops5', name: lang==='en'?"Lightning fingers":"Bleskové prsty", emoji: '⚡', metric: 'drops', target: 5, reward: 400, type: 'achievement' },
  { id: 'earn10k', name: lang==='en'?"First fortune":"První majlant", emoji: '💰', metric: 'earned', target: 10000, reward: 1000, type: 'achievement' },
  { id: 'earn100k', name: lang==='en'?"Tycoon":"Magnát", emoji: '🏦', metric: 'earned', target: 100000, reward: 10000, type: 'achievement' },
  { id: 'q-daily', name: lang==='en'?"Claim your daily reward":"Vyzvedni denní odměnu", emoji: '📅', metric: 'dailies', target: 1, reward: 50, type: 'daily' },
  { id: 'q-work2', name: lang==='en'?"Work 2 shifts":"Odpracuj 2 směny", emoji: '🔨', metric: 'works', target: 2, reward: 120, type: 'daily' },
  { id: 'q-gamble1', name: lang==='en'?"Win a bet":"Vyhraj sázku", emoji: '🎰', metric: 'gambleWins', target: 1, reward: 150, type: 'daily' },
];

export function EventsConfig({
  guildId, eco: ecoInitial, giveaway: gwInitial, achievements: achInitial, roles, textChannels, lang, only,
}: {
  guildId: string;
  eco: EventsEcoConfig;
  giveaway: EventsGuildSettings;
  achievements: EventsAchievementDef[] | null;
  roles: { id: string; name: string }[];
  textChannels: { id: string; name: string }[];
  lang: Locale;
  /** Zobrazit jen jednu sekci (samostatné taby Events dashboardu). */
  only?: 'eco' | 'gw' | 'ach';
}) {
  const t = T[lang];
  const [eco, setEco] = useState<EventsEcoConfig>(ecoInitial);
  const [gw, setGw] = useState({
    managerRoleId: gwInitial.managerRoleId ?? null,
    color: gwInitial.color ?? '#8b5cf6',
    emoji: gwInitial.emoji ?? '🎉',
    pingRoleId: gwInitial.pingRoleId ?? null,
    logChannelId: gwInitial.logChannelId ?? null,
    dmWinners: gwInitial.dmWinners ?? true,
    bonusRoles: gwInitial.bonusRoles ?? [],
    eventGiveRoleIds: Array.isArray(gwInitial.eventGiveRoleIds) ? gwInitial.eventGiveRoleIds : [],
    eventRemoveRoleIds: Array.isArray(gwInitial.eventRemoveRoleIds) ? gwInitial.eventRemoveRoleIds : [],
  });
  const [resetDefaults,setResetDefaults] = useState(false);
  const [ach, setAch] = useState<EventsAchievementDef[]>(achInitial ?? defaultAchievements(lang));
  const [st, setSt] = useState<Record<string, FeatureResult | null>>({});
  const [pending, startTransition] = useTransition();

  const e = (patch: Partial<EventsEcoConfig>) => setEco((s) => ({ ...s, ...patch }));
  const run = (key: string, fn: () => Promise<FeatureResult>) =>
    startTransition(async () => {
      const r = await fn();
      setSt((s) => ({ ...s, [key]: r }));
    });

  const metricOptions = Object.entries(t.metrics) as [string, string][];

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-400">{t.intro}</p>

      {/* ===== Ekonomika ===== */}
      {(!only || only === 'eco') && (
      <section className="card card-toned space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">{t.eco}</h2>
            <p className="mt-1 text-sm text-slate-400">{t.ecoSub}</p>
          </div>
          <Toggle on={eco.enabled} onChange={(v) => e({ enabled: v })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t.currency}><input value={eco.currency} onChange={(ev) => e({ currency: ev.target.value })} maxLength={64} className="input-base w-full" /></Field>
          <Field label={t.currencyName}><input value={eco.currencyName} onChange={(ev) => e({ currencyName: ev.target.value })} maxLength={30} className="input-base w-full" /></Field>
          <Field label={t.start}><NumInput value={eco.startBalance} onChange={(v) => e({ startBalance: v })} min={0} max={10000} className="!w-28" /></Field>
          <Field label={t.daily}><NumInput value={eco.dailyAmount} onChange={(v) => e({ dailyAmount: v })} min={1} max={20000} className="!w-28" /></Field>
          <Field label={t.streak}><NumInput value={eco.dailyStreakBonus} onChange={(v) => e({ dailyStreakBonus: v })} min={0} max={2000} className="!w-28" /></Field>
          <Field label={t.weekly}><NumInput value={eco.weeklyAmount} onChange={(v) => e({ weeklyAmount: v })} min={1} max={100000} className="!w-28" /></Field>
          <Field label={t.work}>
            <div className="flex flex-wrap gap-2">
              <NumInput value={eco.workMin} onChange={(v) => e({ workMin: v })} min={1} max={50000} className="!w-24" />
              <NumInput value={eco.workMax} onChange={(v) => e({ workMax: v })} min={1} max={50000} className="!w-24" />
              <NumInput value={eco.workCooldownMin} onChange={(v) => e({ workCooldownMin: v })} min={5} max={1440} className="!w-24" />
            </div>
          </Field>
          <Field label={t.beg}>
            <div className="flex flex-wrap gap-2">
              <NumInput value={eco.begMin} onChange={(v) => e({ begMin: v })} min={1} max={5000} className="!w-24" />
              <NumInput value={eco.begMax} onChange={(v) => e({ begMax: v })} min={1} max={5000} className="!w-24" />
              <NumInput value={eco.begCooldownMin} onChange={(v) => e({ begCooldownMin: v })} min={1} max={120} className="!w-24" />
            </div>
          </Field>
          <Field label={t.bets}>
            <div className="flex flex-wrap gap-2">
              <NumInput value={eco.betMin} onChange={(v) => e({ betMin: v })} min={1} max={1000} className="!w-24" />
              <NumInput value={eco.betMax} onChange={(v) => e({ betMax: v })} min={100} max={500000} className="!w-28" />
            </div>
          </Field>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <span className="text-sm font-medium text-slate-200">{t.rob}</span>
            <label className="flex items-center gap-2 text-xs text-slate-400">{t.robOn} <Toggle on={eco.robEnabled} onChange={(v) => e({ robEnabled: v })} /></label>
            <label className="flex items-center gap-2 text-xs text-slate-400">{t.robChance} <NumInput value={eco.robChance} onChange={(v) => e({ robChance: v })} min={1} max={90} /></label>
            <label className="flex items-center gap-2 text-xs text-slate-400">{t.robMax} <NumInput value={eco.robMaxStealPct} onChange={(v) => e({ robMaxStealPct: v })} min={1} max={75} /></label>
            <label className="flex items-center gap-2 text-xs text-slate-400">{t.robFine} <NumInput value={eco.robFinePct} onChange={(v) => e({ robFinePct: v })} min={0} max={75} /></label>
            <label className="flex items-center gap-2 text-xs text-slate-400">{t.robCd} <NumInput value={eco.robCooldownMin} onChange={(v) => e({ robCooldownMin: v })} min={10} max={1440} /></label>
          </div>
        </div>

        {/* Dropy */}
        <div className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/[0.04] p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">{t.drops}</div>
              <div className="mt-0.5 text-xs text-slate-500">{t.dropsSub}</div>
            </div>
            <Toggle on={eco.dropsEnabled} onChange={(v) => e({ dropsEnabled: v })} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t.dropAmount}>
              <div className="flex gap-2">
                <NumInput value={eco.dropMin} onChange={(v) => e({ dropMin: v })} min={1} max={5000} className="!w-24" />
                <NumInput value={eco.dropMax} onChange={(v) => e({ dropMax: v })} min={1} max={20000} className="!w-24" />
              </div>
            </Field>
            <Field label={t.dropChance}><NumInput value={eco.dropChance} onChange={(v) => e({ dropChance: v })} min={1} max={50} /></Field>
            <Field label={t.dropActive}><NumInput value={eco.dropMinActive} onChange={(v) => e({ dropMinActive: v })} min={2} max={20} /></Field>
            <Field label={t.dropCd}><NumInput value={eco.dropCooldownMin} onChange={(v) => e({ dropCooldownMin: v })} min={1} max={120} /></Field>
          </div>
          <div className="mt-4">
            <Field label={t.dropChannels} hint={t.dropChannelsHint}>
              <ChipMultiSelect options={textChannels} selected={eco.dropChannelIds} onChange={(v) => e({ dropChannelIds: v.slice(0, 10) })} empty={t.noChannels} prefix="#" />
            </Field>
          </div>
        </div>

        <SaveBar value={eco} onDiscard={value=>{setEco(value);setSt(s=>({...s,eco:null}));}} pending={pending} status={st.eco ?? null} saveLabel={t.save} savingLabel={t.saving} onSave={() => run('eco', () => saveEventsEcoAction(guildId, eco))} />
      </section>
      )}

      {/* ===== Giveawaye ===== */}
      {(!only || only === 'gw') && (
      <section className="card card-toned space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">{t.gw}</h2>
          <p className="mt-1 text-sm text-slate-400">{t.gwSub}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t.managerRole} hint={t.managerHint}>
            <select value={gw.managerRoleId ?? ''} onChange={(ev) => setGw((s) => ({ ...s, managerRoleId: ev.target.value || null }))} className="input-base w-full">
              <option value="">{t.off}</option>
              {roles.map((r) => <option key={r.id} value={r.id}>@ {r.name}</option>)}
            </select>
          </Field>
          <Field label={t.color}><input value={gw.color} onChange={(ev) => setGw((s) => ({ ...s, color: ev.target.value }))} maxLength={7} className="input-base w-full font-mono" placeholder="#8b5cf6" /></Field>
          <Field label={t.emoji}><input value={gw.emoji} onChange={(ev) => setGw((s) => ({ ...s, emoji: ev.target.value }))} maxLength={64} className="input-base w-full" /></Field>
          <Field label={t.pingRole}>
            <select value={gw.pingRoleId ?? ''} onChange={(ev) => setGw((s) => ({ ...s, pingRoleId: ev.target.value || null }))} className="input-base w-full">
              <option value="">{t.off}</option>
              {roles.map((r) => <option key={r.id} value={r.id}>@ {r.name}</option>)}
            </select>
          </Field>
          <Field label={t.logChannel}>
            <select value={gw.logChannelId ?? ''} onChange={(ev) => setGw((s) => ({ ...s, logChannelId: ev.target.value || null }))} className="input-base w-full">
              <option value="">{t.off}</option>
              {textChannels.map((c) => <option key={c.id} value={c.id}># {c.name}</option>)}
            </select>
          </Field>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <span className="text-sm font-medium text-slate-200">{t.dmWinners}</span>
            <Toggle on={gw.dmWinners} onChange={(v) => setGw((s) => ({ ...s, dmWinners: v }))} />
          </div>
        </div>
        <Field label={t.bonus} hint={t.bonusHint}>
          <div className="space-y-2">
            {gw.bonusRoles.map((b, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <select
                  value={b.roleId}
                  onChange={(ev) => setGw((s) => ({ ...s, bonusRoles: s.bonusRoles.map((x, j) => (j === i ? { ...x, roleId: ev.target.value } : x)) }))}
                  className="input-base flex-1"
                >
                  {roles.map((r) => <option key={r.id} value={r.id}>@ {r.name}</option>)}
                </select>
                <span className="text-xs text-slate-500">+</span>
                <NumInput value={b.extra} onChange={(v) => setGw((s) => ({ ...s, bonusRoles: s.bonusRoles.map((x, j) => (j === i ? { ...x, extra: v } : x)) }))} min={1} max={9} />
                <span className="text-xs text-slate-500">{t.extra}</span>
                <button onClick={() => setGw((s) => ({ ...s, bonusRoles: s.bonusRoles.filter((_, j) => j !== i) }))} className="text-slate-500 transition-colors hover:text-red-300">✕</button>
              </div>
            ))}
            {gw.bonusRoles.length < 10 && roles.length > 0 && (
              <button onClick={() => setGw((s) => ({ ...s, bonusRoles: [...s.bonusRoles, { roleId: roles[0].id, extra: 1 }] }))} className="btn-ghost !px-3 !py-1.5 text-xs">
                {t.bonusAdd}
              </button>
            )}
          </div>
        </Field>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.04] p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/10 text-lg ring-1 ring-emerald-400/25">💰</span>
              <div>
                <div className="text-sm font-semibold text-white">{t.eventGiveRoles}</div>
                <div className="text-xs text-slate-500">{t.eventGiveHint}</div>
              </div>
            </div>
            <ChipMultiSelect options={roles} selected={gw.eventGiveRoleIds} onChange={(v) => setGw((s) => ({ ...s, eventGiveRoleIds: v.slice(0, 20) }))} empty={t.noRoles} prefix="@" />
          </div>

          <div className="rounded-2xl border border-rose-400/25 bg-rose-500/[0.04] p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-lg ring-1 ring-rose-400/25">🗑️</span>
              <div>
                <div className="text-sm font-semibold text-white">{t.eventRemoveRoles}</div>
                <div className="text-xs text-slate-500">{t.eventRemoveHint}</div>
              </div>
            </div>
            <ChipMultiSelect options={roles} selected={gw.eventRemoveRoleIds} onChange={(v) => setGw((s) => ({ ...s, eventRemoveRoleIds: v.slice(0, 20) }))} empty={t.noRoles} prefix="@" />
          </div>
        </div>

        <SaveBar value={gw} onDiscard={value=>{setGw(value);setSt(s=>({...s,gw:null}));}} pending={pending} status={st.gw ?? null} saveLabel={t.save} savingLabel={t.saving} onSave={() => run('gw', () => saveEventsGiveawayAction(guildId, gw))} />
      </section>
      )}

      {/* ===== Achievementy ===== */}
      {(!only || only === 'ach') && (
      <section className="card card-toned space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">{t.ach}</h2>
            <p className="mt-1 text-sm text-slate-400">{t.achSub}</p>
          </div>
          <button
            onClick={() => {
              if (!window.confirm(t.confirmReset)) return;
              setAch(structuredClone(defaultAchievements(lang)));
              setResetDefaults(true);
              setSt(s=>({...s,ach:null}));
            }}
            className="btn-ghost !px-3 !py-1.5 text-xs"
          >
            {t.resetAch}
          </button>
        </div>
        <div className="space-y-2">
          {ach.map((a, i) => (
            <div key={a.id} className="grid gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-[64px_1fr_170px_100px_100px_150px_28px] sm:items-center">
              <input value={a.emoji} onChange={(ev) => setAch((s) => s.map((x, j) => (j === i ? { ...x, emoji: ev.target.value } : x)))} maxLength={8} className="input-base !py-1.5 text-center" title={t.achEmoji} />
              <input value={a.name} onChange={(ev) => setAch((s) => s.map((x, j) => (j === i ? { ...x, name: ev.target.value } : x)))} maxLength={60} className="input-base !py-1.5" placeholder={t.achName} />
              <select value={a.metric} onChange={(ev) => setAch((s) => s.map((x, j) => (j === i ? { ...x, metric: ev.target.value } : x)))} className="input-base !py-1.5" title={t.achMetric}>
                {metricOptions.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
              <NumInput value={a.target} onChange={(v) => setAch((s) => s.map((x, j) => (j === i ? { ...x, target: v } : x)))} min={1} max={1000000} className="!w-full" />
              <NumInput value={a.reward} onChange={(v) => setAch((s) => s.map((x, j) => (j === i ? { ...x, reward: v } : x)))} min={0} max={100000} className="!w-full" />
              <select value={a.type} onChange={(ev) => setAch((s) => s.map((x, j) => (j === i ? { ...x, type: ev.target.value as 'achievement' | 'daily' } : x)))} className="input-base !py-1.5" title={t.achType}>
                <option value="achievement">{t.typeAch}</option>
                <option value="daily">{t.typeDaily}</option>
              </select>
              <button onClick={() => setAch((s) => s.filter((_, j) => j !== i))} className="justify-self-center text-slate-500 transition-colors hover:text-red-300">✕</button>
            </div>
          ))}
          {ach.length < 30 && (
            <button
              onClick={() => setAch((s) => [...s, { id: `custom-${Date.now().toString(36)}`, name: '', emoji: '🏅', metric: 'works', target: 5, reward: 100, type: 'achievement' }])}
              className="btn-ghost w-full !py-2 text-sm"
            >
              {t.addAch}
            </button>
          )}
        </div>
        <SaveBar value={{ach,resetDefaults}} onDiscard={value=>{setAch(value.ach);setResetDefaults(value.resetDefaults);setSt(s=>({...s,ach:null}));}} pending={pending} status={st.ach ?? null} saveLabel={t.save} savingLabel={t.saving} onSave={() => run('ach', () => saveEventsAchievementsAction(guildId, ach, resetDefaults && JSON.stringify(ach)===JSON.stringify(defaultAchievements(lang))))} />
      </section>
      )}
    </div>
  );
}
