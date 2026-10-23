'use client';
import { ResourceSelect } from '@/components/ResourceSelect';

import { useState, useTransition } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import type { LevelingConfig as TLeveling } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { saveLeveling } from './mod-actions';
import { Toggle, Field, NumInput, ChipMultiSelect, SaveBar } from './FeatureControls';
import { IconChart, IconZap, IconMessage, IconBadgeCheck, IconPlus, IconX } from '@/components/icons';

const T = {
  cs: {
    enable: 'Leveling & XP', enableHint: 'Členové sbírají XP za aktivitu a stoupají v úrovních (styl Arcane).',
    on: 'Zapnuto', off: 'Vypnuto',
    tuning: 'Nastavení XP', xpPer: 'XP za zprávu', xpPerHint: 'Základ; bot přidá ještě malý náhodný bonus.',
    cooldown: 'Cooldown (s)', cooldownHint: 'Jak často může jeden člověk získat XP.',
    boosters: 'XP booster role', boostersHint: 'Násobitel se aplikuje na získané XP včetně náhodného bonusu. Má-li člen více booster rolí, použije se pouze nejvyšší násobitel.',
    boosterRole: 'Booster role', multiplier: 'Násobitel XP', addBooster: 'Přidat booster', noBoosters: 'Zatím nejsou nastavené žádné XP boostery.',
    announce: 'Oznamovat level-up', announceHint: 'Bot pošle zprávu, když někdo postoupí.',
    levelUpMsg: 'Oznámení o postupu', levelUpMsgHint: 'Značky: {user}, {user.name}, {level}, {server}. Prázdné = výchozí zpráva.',
    levelUpMsgDef: 'Gratulujeme {user}! Dosáhl jsi úrovně **{level}**.',
    levelCard: 'Ukázka oznámení', levelCardHint: 'Bot pošle oznámení ve stylovaném Discord embedu.',
    channel: 'Kanál pro oznámení', channelHint: 'Prázdné = oznámí ve stejném kanálu, kde člen psal.', pick: 'stejný kanál',
    rewards: 'Odměny za úrovně', rewardsHint: 'Při dosažení úrovně bot automaticky přidělí roli.',
    addReward: 'Přidat odměnu', atLevel: 'Úroveň', giveRole: '→ role',
    removeRow: 'Odebrat řádek', noRewards: 'Zatím nejsou nastavené žádné odměny.',
    exempt: 'Výjimky', ignoredChannels: 'Kanály bez XP', noXpRoles: 'Role bez XP', noChannels: 'Žádné kanály.', noRoles: 'Žádné role.',
    preview: 'Náhled', previewToday: 'dnes', newLevel: 'NOVÁ ÚROVEŇ', levelLabel: 'Nová úroveň', member: 'ČLEN',
    save: 'Uložit leveling', saving: 'Ukládám…', pickRole: 'vyber roli',
  },
  en: {
    enable: 'Leveling & XP', enableHint: 'Members earn XP for activity and rank up (Arcane-style).',
    on: 'On', off: 'Off',
    tuning: 'XP settings', xpPer: 'XP per message', xpPerHint: 'Base; the bot adds a small random bonus on top.',
    cooldown: 'Cooldown (s)', cooldownHint: 'How often one person can earn XP.',
    boosters: 'XP booster roles', boostersHint: 'The multiplier applies to earned XP, including the random bonus. If a member has multiple booster roles, only the highest multiplier is used.',
    boosterRole: 'Booster role', multiplier: 'XP multiplier', addBooster: 'Add booster', noBoosters: 'No XP boosters configured yet.',
    announce: 'Announce level-ups', announceHint: 'The bot posts a message when someone ranks up.',
    levelUpMsg: 'Level-up announcement', levelUpMsgHint: 'Tokens: {user}, {user.name}, {level}, {server}. Empty = default message.',
    levelUpMsgDef: 'Congratulations {user}! You reached level **{level}**.',
    levelCard: 'Announcement preview', levelCardHint: 'The bot sends the announcement in a styled Discord embed.',
    channel: 'Announcement channel', channelHint: 'Empty = announces in the channel where the member typed.', pick: 'same channel',
    rewards: 'Level rewards', rewardsHint: 'On reaching a level the bot auto-assigns a role.',
    addReward: 'Add reward', atLevel: 'Level', giveRole: '→ role',
    removeRow: 'Remove row', noRewards: 'No level rewards configured yet.',
    exempt: 'Exemptions', ignoredChannels: 'No-XP channels', noXpRoles: 'No-XP roles', noChannels: 'No channels.', noRoles: 'No roles.',
    preview: 'Preview', previewToday: 'today', newLevel: 'LEVEL UP', levelLabel: 'New level', member: 'MEMBER',
    save: 'Save leveling', saving: 'Saving…', pickRole: 'pick a role',
  },
} as const;

type EditableLevelingConfig = TLeveling & { xpBoostRoles: NonNullable<TLeveling['xpBoostRoles']> };

const DEFAULT: EditableLevelingConfig = {
  enabled: false, xpPerMessage: 20, cooldownSec: 60, announce: true, levelUpMessage: '', levelUpChannelId: null, roleRewards: [], xpBoostRoles: [], ignoredChannels: [], noXpRoles: [],
};

export function LevelingConfig({ guildId, initial, roles, textChannels, lang }: { guildId: string; initial?: TLeveling; roles: SimpleRole[]; textChannels: SimpleChannel[]; lang: Locale }) {
  const t = T[lang];
  const seed: EditableLevelingConfig = {
    ...DEFAULT, ...initial,
    roleRewards: initial?.roleRewards ?? [], xpBoostRoles: initial?.xpBoostRoles ?? [], ignoredChannels: initial?.ignoredChannels ?? [], noXpRoles: initial?.noXpRoles ?? [],
  };
  const [cfg, setCfg] = useState<EditableLevelingConfig>(seed);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const reducedMotion = useReducedMotion();

  const save = () => startTransition(async () => setStatus(await saveLeveling(guildId, cfg)));
  const addReward = () => { if (cfg.roleRewards.length >= 30) return; setCfg((c) => ({ ...c, roleRewards: [...c.roleRewards, { level: 5, roleId: '' }] })); };
  const addBooster = () => { if (cfg.xpBoostRoles.length >= 30) return; setCfg((c) => ({ ...c, xpBoostRoles: [...c.xpBoostRoles, { roleId: '', multiplier: 1.5 }] })); };

  const previewText = (cfg.levelUpMessage.trim() || t.levelUpMsgDef)
    .replaceAll('{user}', lang === 'cs' ? '@Člen' : '@Member')
    .replaceAll('{user.name}', lang === 'cs' ? 'Člen' : 'Member')
    .replaceAll('{level}', '7')
    .replaceAll('{server}', lang === 'cs' ? 'Můj server' : 'My server');

  return (
    <div className="space-y-6">
      {/* Master */}
      <div className="card-toned" style={{ '--tone-from': '#f28c28', '--tone-to': '#8b5cf6' } as React.CSSProperties}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300 ring-1 ring-brand-400/30"><IconChart width={20} height={20} /></span>
            <div><h2 className="text-lg font-semibold text-white">{t.enable}</h2><p className="mt-0.5 text-sm text-slate-400">{t.enableHint}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <Toggle on={cfg.enabled} onChange={(v) => setCfg((c) => ({ ...c, enabled: v }))} label={t.enable} />
            <span className={`text-sm font-semibold ${cfg.enabled ? 'text-emerald-300' : 'text-slate-500'}`}>{cfg.enabled ? t.on : t.off}</span>
          </div>
        </div>
      </div>

      <fieldset disabled={!cfg.enabled} className={`min-w-0 space-y-6 ${cfg.enabled ? '' : 'opacity-50'}`}>
        {/* XP tuning */}
        <section className="card">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconZap width={15} height={15} className="text-accent-300" />{t.tuning}</h3>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <Field label={t.xpPer} hint={t.xpPerHint}><NumInput value={cfg.xpPerMessage} onChange={(v) => setCfg((c) => ({ ...c, xpPerMessage: v }))} min={1} max={500} className="!w-24 !min-h-11" /></Field>
            <Field label={t.cooldown} hint={t.cooldownHint}><NumInput value={cfg.cooldownSec} onChange={(v) => setCfg((c) => ({ ...c, cooldownSec: v }))} min={0} max={3600} className="!w-24 !min-h-11" /></Field>
            <Field label={t.announce} hint={t.announceHint}><Toggle on={cfg.announce} onChange={(v) => setCfg((c) => ({ ...c, announce: v }))} label={t.announce} /></Field>
          </div>
        </section>

        {/* Booster roles */}
        <section className="card border-orange-400/20">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconZap width={15} height={15} className="text-orange-300" />{t.boosters}</h3>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">{t.boostersHint}</p>
            </div>
            <button type="button" onClick={addBooster} disabled={cfg.xpBoostRoles.length >= 30} className="btn-ghost !min-h-11 !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"><IconPlus width={14} height={14} />{t.addBooster}</button>
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_180px_52px] gap-3 border-b border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:grid">
              <span>{t.boosterRole}</span><span>{t.multiplier}</span><span />
            </div>
            {cfg.xpBoostRoles.length === 0 ? (
              <p className="px-4 py-5 text-sm text-slate-400">{t.noBoosters}</p>
            ) : (
              <div role="list" aria-label={t.boosters}>
                <AnimatePresence initial={false}>
                  {cfg.xpBoostRoles.map((boost, i) => (
                    <motion.div key={i} role="listitem" layout initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }} className="grid grid-cols-1 gap-3 border-b border-white/[0.07] p-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_180px_52px] sm:items-center">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-400 sm:sr-only">{t.boosterRole}</label>
                        <ResourceSelect value={boost.roleId} onChange={roleId => setCfg(c => ({ ...c, xpBoostRoles: c.xpBoostRoles.map((item, j) => j === i ? { ...item, roleId } : item) }))} options={roles} label={`${t.boosterRole} ${i + 1}`} prefix="@"/>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-400 sm:sr-only" htmlFor={`xp-boost-${i}`}>{t.multiplier}</label>
                        <div className="flex items-center gap-2">
                          <input id={`xp-boost-${i}`} type="number" min={1} max={10} step={0.25} value={boost.multiplier} onChange={e => setCfg(c => ({ ...c, xpBoostRoles: c.xpBoostRoles.map((item, j) => j === i ? { ...item, multiplier: Math.round(Math.max(1, Math.min(10, Number(e.target.value) || 1)) * 100) / 100 } : item) }))} className="input-base !w-24 !min-h-11 text-center tabular-nums"/>
                          <span className="text-sm font-semibold text-orange-200">×</span>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button type="button" onClick={() => setCfg(c => ({ ...c, xpBoostRoles: c.xpBoostRoles.filter((_, j) => j !== i) }))} aria-label={`${t.removeRow} ${i + 1}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"><IconX width={15} height={15}/></button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </section>

        {/* Level-up message */}
        <section className={`card ${cfg.announce ? '' : 'pointer-events-none opacity-50'}`}>
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconMessage width={15} height={15} className="text-brand-300" />{t.levelUpMsg}</h3>
            <p className="mt-1 text-xs text-slate-400">{t.levelCardHint}</p>
          </div>
          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.9fr)]">
            <div className="space-y-4">
              <Field label={t.levelUpMsg} hint={t.levelUpMsgHint}>
                <textarea value={cfg.levelUpMessage} maxLength={1000} rows={3} onChange={(e) => setCfg((c) => ({ ...c, levelUpMessage: e.target.value }))} placeholder={t.levelUpMsgDef} className="input-base resize-y text-[13px]" />
              </Field>
              <Field label={t.channel} hint={t.channelHint}>
                <ResourceSelect value={cfg.levelUpChannelId??''} onChange={v=>setCfg(c=>({...c,levelUpChannelId:v||null}))} options={textChannels} label={lang==='cs'?'Kanál pro oznámení':'Announcement channel'} prefix="#"/>
              </Field>
            </div>
            <div role="region" aria-label={t.preview}>
              <span className="block text-sm font-medium text-slate-200">{t.levelCard}</span>
              <div className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-[#202127] shadow-[0_16px_40px_rgba(0,0,0,0.24)]">
                <div className="h-1 bg-gradient-to-r from-orange-400 via-amber-300 to-violet-400"/>
                <div className="p-4">
                  <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-orange-300"><IconZap width={14} height={14}/>{t.newLevel}</div>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-100">{previewText.replace(/\*\*/g, '')}</p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
                    <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-slate-500">{t.levelLabel}</span>
                    <span className="rounded-lg border border-orange-300/20 bg-orange-300/10 px-3 py-1.5 text-sm font-bold tabular-nums text-orange-200">07</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500"><span className="grid h-6 w-6 place-items-center rounded-full bg-violet-400/15 text-[9px] text-violet-200">P</span>{t.member}<span className="ml-auto">{t.previewToday}</span></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Role rewards */}
        <section className="card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconBadgeCheck width={15} height={15} className="text-emerald-300" />{t.rewards}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{t.rewardsHint}</p>
            </div>
            <button type="button" onClick={addReward} disabled={cfg.roleRewards.length >= 30} className="btn-ghost !min-h-11 !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"><IconPlus width={14} height={14} />{t.addReward}</button>
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
            <div aria-hidden="true" className="hidden grid-cols-[140px_minmax(0,1fr)_52px] gap-3 border-b border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:grid">
              <span>{t.atLevel}</span><span>{t.giveRole}</span><span />
            </div>
            {cfg.roleRewards.length === 0 ? (
              <p className="px-4 py-5 text-sm text-slate-400">{t.noRewards}</p>
            ) : (
              <div role="list" aria-label={t.rewards}>
                <AnimatePresence initial={false}>
                  {cfg.roleRewards.map((rr, i) => (
                    <motion.div key={i} role="listitem" layout initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }} className="grid grid-cols-1 gap-3 border-b border-white/[0.07] p-3 last:border-b-0 sm:grid-cols-[140px_minmax(0,1fr)_52px] sm:items-center">
                      <label className="block text-xs font-medium text-slate-400 sm:text-slate-200">
                        <span className="mb-1.5 block sm:sr-only">{t.atLevel}</span>
                        <NumInput value={rr.level} onChange={(v) => setCfg((c) => ({ ...c, roleRewards: c.roleRewards.map((x, j) => (j === i ? { ...x, level: v } : x)) }))} min={1} max={1000} className="!w-24 !min-h-11" />
                      </label>
                      <div>
                        <span className="mb-1.5 block text-xs font-medium text-slate-400 sm:sr-only">{t.giveRole}</span>
                        <ResourceSelect value={rr.roleId} onChange={roleId=>setCfg(c=>({...c,roleRewards:c.roleRewards.map((x,j)=>j===i?{...x,roleId}:x)}))} options={roles} label={`${lang==='cs'?'Role za úroveň':'Level reward role'} ${i + 1}`} prefix="@"/>
                      </div>
                      <div className="flex justify-end">
                        <button type="button" onClick={() => setCfg((c) => ({ ...c, roleRewards: c.roleRewards.filter((_, j) => j !== i) }))} aria-label={`${t.removeRow} ${i + 1}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"><IconX width={15} height={15} /></button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </section>

        {/* Výjimky */}
        <section className="card">
          <h3 className="text-sm font-semibold text-white">{t.exempt}</h3>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Field label={t.ignoredChannels}><ChipMultiSelect options={textChannels} selected={cfg.ignoredChannels} onChange={(v) => setCfg((c) => ({ ...c, ignoredChannels: v }))} empty={t.noChannels} prefix="#" /></Field>
            <Field label={t.noXpRoles}><ChipMultiSelect options={roles} selected={cfg.noXpRoles} onChange={(v) => setCfg((c) => ({ ...c, noXpRoles: v }))} empty={t.noRoles} prefix="@" /></Field>
          </div>
        </section>
      </fieldset>

      <SaveBar onDiscard={value=>{setCfg(value);setStatus(null);}} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
