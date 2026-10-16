'use client';
import { ResourceSelect } from '@/components/ResourceSelect';

// Dočasné hlasové kanály (join-to-create): člen vleze do hub kanálu,
// bot mu vytvoří vlastní kanál podle šablony názvu a po vyprázdnění smaže.

import { useState, useTransition } from 'react';
import { motion } from 'motion/react';
import { Toggle, Field, NumInput, SaveBar } from './FeatureControls';
import { saveTempVoice } from './mod-actions';
import type { TempVoiceConfig as TV } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

type Chan = { id: string; name: string };

const T = {
  cs: {
    title: '🔊 Dočasné voice kanály',
    sub: 'Join-to-create: člen vleze do hub kanálu a bot mu okamžitě vytvoří vlastní hlasový kanál. Majitel si ho může přejmenovat, zamknout i spravovat lidi — a jakmile se vyprázdní, kanál zmizí.',
    enable: 'Zapnout dočasné voice kanály',
    hub: 'Hub kanál („➕ Vytvořit kanál")',
    hubHint: 'Hlasový kanál, do kterého se členové připojí, když chtějí vlastní.',
    hubNone: '— vyber hlasový kanál —',
    cat: 'Kategorie nových kanálů',
    catHint: 'Kam se dočasné kanály zakládají. Prázdné = stejná kategorie jako hub.',
    catNone: '— stejná jako hub —',
    tpl: 'Šablona názvu',
    tplHint: 'Placeholdery: {user} = jméno člena, {count} = pořadové číslo.',
    limit: 'Limit členů (0 = bez limitu)',
    perms: 'Bot potřebuje: Zobrazit kanály, Spravovat kanály, Spravovat role, Připojit se, Přesouvat členy, Ztlumit členy a Ohlušit členy — a POZOR: i v kategorii, kde se kanály zakládají (práva kategorie přepisují serverová). Bez „Spravovat role" se kanál vytvoří, ale majitel ho nebude moci spravovat.',
    preview: 'Náhled',
    save: '💾 Uložit voice kanály',
    saving: 'Ukládám…',
  },
  en: {
    title: '🔊 Temporary voice channels',
    sub: 'Join-to-create: a member joins the hub channel and the bot instantly creates their own voice channel. The owner can rename, lock and manage it — and once empty, it disappears.',
    enable: 'Enable temporary voice channels',
    hub: 'Hub channel ("➕ Create channel")',
    hubHint: 'The voice channel members join when they want their own.',
    hubNone: '— pick a voice channel —',
    cat: 'Category for new channels',
    catHint: 'Where temporary channels get created. Empty = same category as the hub.',
    catNone: '— same as the hub —',
    tpl: 'Name template',
    tplHint: 'Placeholders: {user} = member name, {count} = sequence number.',
    limit: 'User limit (0 = unlimited)',
    perms: 'The bot needs: View Channels, Manage Channels, Manage Roles, Connect, Move Members, Mute Members and Deafen Members — and NOTE: also in the category where channels are created (category overrides beat server-level perms). Without "Manage Roles" the channel gets created, but the owner cannot manage it.',
    preview: 'Preview',
    save: '💾 Save voice channels',
    saving: 'Saving…',
  },
} as const;

const DEFAULTS: TV = { enabled: false, hubChannelId: null, categoryId: null, nameTemplate: '🔊 {user}', userLimit: 0 };

export function TempVoiceConfig({
  guildId,
  initial,
  voiceChannels,
  categories,
  lang,
}: {
  guildId: string;
  initial: TV | undefined;
  voiceChannels: Chan[];
  categories: Chan[];
  lang: Locale;
}) {
  const t = T[lang];
  const [cfg, setCfg] = useState<TV>({ ...DEFAULTS, ...initial });
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const patch = (p: Partial<TV>) => setCfg((c) => ({ ...c, ...p }));

  const previewName = (cfg.nameTemplate || '🔊 {user}').replaceAll('{user}', 'Pepa').replaceAll('{count}', '3');

  const save = () =>
    startTransition(async () => {
      setStatus(await saveTempVoice(guildId, cfg));
    });

  return (
    <div className="space-y-5">
      <div className="card card-toned space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">{t.title}</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">{t.sub}</p>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-slate-300">
            {t.enable}
            <Toggle on={cfg.enabled} onChange={(v) => patch({ enabled: v })} />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.hub} hint={t.hubHint}>
            <ResourceSelect value={cfg.hubChannelId??''} onChange={v=>patch({hubChannelId:v||null})} options={voiceChannels} label={t.hub} placeholder={t.hubNone}/>
          </Field>
          <Field label={t.cat} hint={t.catHint}>
            <ResourceSelect value={cfg.categoryId??''} onChange={v=>patch({categoryId:v||null})} options={categories} label={t.cat} placeholder={t.catNone}/>
          </Field>
          <Field label={t.tpl} hint={t.tplHint}>
            <input className="input-base" value={cfg.nameTemplate} maxLength={90} onChange={(e) => patch({ nameTemplate: e.target.value })} placeholder="🔊 {user}" />
          </Field>
          <Field label={t.limit}>
            <NumInput value={cfg.userLimit} min={0} max={99} onChange={(v) => patch({ userLimit: v })} className="!w-24" />
          </Field>
        </div>

        {/* Náhled kanálu ve stylu Discordu */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.preview}</div>
          <div className="mt-2 max-w-sm rounded-xl border border-white/10 bg-[#2b2d31] p-3 text-sm">
            <div className="flex items-center gap-2 text-[#949ba4]">
              <span aria-hidden>🔊</span>
              <motion.span key={previewName} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className="text-[#dbdee1]">
                {previewName}
              </motion.span>
              {cfg.userLimit > 0 && <span className="ml-auto rounded bg-[#3f4248] px-1.5 text-[11px]">1/{cfg.userLimit}</span>}
            </div>
            <div className="mt-1.5 flex items-center gap-2 pl-6 text-[13px] text-[#dbdee1]">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-600 text-[8px] font-bold text-white" aria-hidden>P</span>
              Pepa
              <span className="ml-1 rounded bg-emerald-500/20 px-1 text-[9px] font-bold text-emerald-300">👑 owner</span>
            </div>
          </div>
        </div>

        <p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-2.5 text-xs text-amber-200/90">⚠️ {t.perms}</p>
      </div>

      <SaveBar onDiscard={value=>{setCfg(value);setStatus(null);}} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
