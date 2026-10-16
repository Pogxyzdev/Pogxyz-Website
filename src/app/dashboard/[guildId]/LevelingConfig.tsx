'use client';
import { ResourceSelect } from '@/components/ResourceSelect';

import { useState, useTransition } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
    announce: 'Oznamovat level-up', announceHint: 'Bot pošle zprávu, když někdo postoupí.',
    levelUpMsg: 'Zpráva o postupu', levelUpMsgHint: 'Značky: {user}, {user.name}, {level}, {server}. Prázdné = výchozí.',
    levelUpMsgDef: '🎉 {user} právě dosáhl úrovně **{level}**! 🚀',
    channel: 'Kanál pro oznámení', channelHint: 'Prázdné = oznámí ve stejném kanálu, kde člen psal.', pick: 'stejný kanál',
    rewards: 'Odměny za úrovně', rewardsHint: 'Při dosažení úrovně bot automaticky přidělí roli.',
    addReward: 'Přidat odměnu', atLevel: 'Úroveň', giveRole: '→ role',
    exempt: 'Výjimky', ignoredChannels: 'Kanály bez XP', noXpRoles: 'Role bez XP', noChannels: 'Žádné kanály.', noRoles: 'Žádné role.',
    preview: 'Náhled', previewToday: 'dnes',
    save: 'Uložit leveling', saving: 'Ukládám…', pickRole: 'vyber roli',
  },
  en: {
    enable: 'Leveling & XP', enableHint: 'Members earn XP for activity and rank up (Arcane-style).',
    on: 'On', off: 'Off',
    tuning: 'XP settings', xpPer: 'XP per message', xpPerHint: 'Base; the bot adds a small random bonus on top.',
    cooldown: 'Cooldown (s)', cooldownHint: 'How often one person can earn XP.',
    announce: 'Announce level-ups', announceHint: 'The bot posts a message when someone ranks up.',
    levelUpMsg: 'Level-up message', levelUpMsgHint: 'Tokens: {user}, {user.name}, {level}, {server}. Empty = default.',
    levelUpMsgDef: '🎉 {user} just reached level **{level}**! 🚀',
    channel: 'Announcement channel', channelHint: 'Empty = announces in the channel where the member typed.', pick: 'same channel',
    rewards: 'Level rewards', rewardsHint: 'On reaching a level the bot auto-assigns a role.',
    addReward: 'Add reward', atLevel: 'Level', giveRole: '→ role',
    exempt: 'Exemptions', ignoredChannels: 'No-XP channels', noXpRoles: 'No-XP roles', noChannels: 'No channels.', noRoles: 'No roles.',
    preview: 'Preview', previewToday: 'today',
    save: 'Save leveling', saving: 'Saving…', pickRole: 'pick a role',
  },
} as const;

const DEFAULT: TLeveling = {
  enabled: false, xpPerMessage: 20, cooldownSec: 60, announce: true, levelUpMessage: '', levelUpChannelId: null, roleRewards: [], ignoredChannels: [], noXpRoles: [],
};

export function LevelingConfig({ guildId, initial, roles, textChannels, lang }: { guildId: string; initial?: TLeveling; roles: SimpleRole[]; textChannels: SimpleChannel[]; lang: Locale }) {
  const t = T[lang];
  const seed: TLeveling = {
    ...DEFAULT, ...initial,
    roleRewards: initial?.roleRewards ?? [], ignoredChannels: initial?.ignoredChannels ?? [], noXpRoles: initial?.noXpRoles ?? [],
  };
  const [cfg, setCfg] = useState<TLeveling>(seed);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () => startTransition(async () => setStatus(await saveLeveling(guildId, cfg)));
  const addReward = () => { if (cfg.roleRewards.length >= 30) return; setCfg((c) => ({ ...c, roleRewards: [...c.roleRewards, { level: 5, roleId: '' }] })); };

  const previewText = (cfg.levelUpMessage.trim() || t.levelUpMsgDef)
    .replaceAll('{user}', lang === 'cs' ? '@Člen' : '@Member')
    .replaceAll('{user.name}', lang === 'cs' ? 'Člen' : 'Member')
    .replaceAll('{level}', '7')
    .replaceAll('{server}', lang === 'cs' ? 'Můj server' : 'My server');

  return (
    <div className="space-y-6">
      {/* Master */}
      <div className="card-toned" style={{ '--tone-from': '#a37af9' } as React.CSSProperties}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300 ring-1 ring-brand-400/30"><IconChart width={20} height={20} /></span>
            <div><h2 className="text-lg font-semibold text-white">{t.enable}</h2><p className="mt-0.5 text-sm text-slate-400">{t.enableHint}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <Toggle on={cfg.enabled} onChange={(v) => setCfg((c) => ({ ...c, enabled: v }))} />
            <span className={`text-sm font-semibold ${cfg.enabled ? 'text-emerald-300' : 'text-slate-500'}`}>{cfg.enabled ? t.on : t.off}</span>
          </div>
        </div>
      </div>

      <div className={cfg.enabled ? 'space-y-6' : 'pointer-events-none space-y-6 opacity-50'}>
        {/* XP tuning */}
        <section className="card">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconZap width={15} height={15} className="text-accent-300" />{t.tuning}</h3>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <Field label={t.xpPer} hint={t.xpPerHint}><NumInput value={cfg.xpPerMessage} onChange={(v) => setCfg((c) => ({ ...c, xpPerMessage: v }))} min={1} max={500} className="!w-24" /></Field>
            <Field label={t.cooldown} hint={t.cooldownHint}><NumInput value={cfg.cooldownSec} onChange={(v) => setCfg((c) => ({ ...c, cooldownSec: v }))} min={0} max={3600} className="!w-24" /></Field>
            <Field label={t.announce} hint={t.announceHint}><Toggle on={cfg.announce} onChange={(v) => setCfg((c) => ({ ...c, announce: v }))} /></Field>
          </div>
        </section>

        {/* Level-up message */}
        <section className={`card ${cfg.announce ? '' : 'pointer-events-none opacity-50'}`}>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><IconMessage width={15} height={15} className="text-brand-300" />{t.levelUpMsg}</h3>
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label={t.levelUpMsg} hint={t.levelUpMsgHint}>
                <textarea value={cfg.levelUpMessage} maxLength={1000} rows={3} onChange={(e) => setCfg((c) => ({ ...c, levelUpMessage: e.target.value }))} placeholder={t.levelUpMsgDef} className="input-base resize-y text-[13px]" />
              </Field>
              <Field label={t.channel} hint={t.channelHint}>
                <ResourceSelect value={cfg.levelUpChannelId??''} onChange={v=>setCfg(c=>({...c,levelUpChannelId:v||null}))} options={textChannels} label={lang==='cs'?'Kanál pro oznámení':'Announcement channel'} prefix="#"/>
              </Field>
            </div>
            <div>
              <span className="block text-sm font-medium text-slate-200">{t.preview}</span>
              <div className="mt-2 rounded-xl border border-white/10 bg-[#313338] p-3 text-sm text-slate-200">{previewText.replace(/\*\*/g, '')}</div>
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
            <button type="button" onClick={addReward} disabled={cfg.roleRewards.length >= 30} className="btn-ghost !px-3 !py-2 text-sm disabled:opacity-40"><IconPlus width={14} height={14} />{t.addReward}</button>
          </div>
          <div className="mt-4 space-y-2">
            <AnimatePresence initial={false}>
              {cfg.roleRewards.map((rr, i) => (
                <motion.div key={i} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-ink-800/50 p-2.5">
                  <span className="text-sm text-slate-400">{t.atLevel}</span>
                  <NumInput value={rr.level} onChange={(v) => setCfg((c) => ({ ...c, roleRewards: c.roleRewards.map((x, j) => (j === i ? { ...x, level: v } : x)) }))} min={1} max={1000} className="!w-20" />
                  <span className="text-sm text-slate-400">{t.giveRole}</span>
                  <ResourceSelect value={rr.roleId} onChange={v=>setCfg(c=>({...c,roleRewards:c.roleRewards.map((x,j)=>j===i?{...x,roleId:v}:x)}))} options={roles} label={lang==='cs'?'Role za úroveň':'Level reward role'} prefix="@"/>
                  <button type="button" onClick={() => setCfg((c) => ({ ...c, roleRewards: c.roleRewards.filter((_, j) => j !== i) }))} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-300"><IconX width={14} height={14} /></button>
                </motion.div>
              ))}
            </AnimatePresence>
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
      </div>

      <SaveBar onDiscard={value=>{setCfg(value);setStatus(null);}} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
