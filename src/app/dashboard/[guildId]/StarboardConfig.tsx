'use client';
import { ResourceSelect } from '@/components/ResourceSelect';

import { useState, useTransition } from 'react';
import { saveStarboard, type FeatureResult } from './mod-actions';
import { Toggle, Field, NumInput, ChipMultiSelect, SaveBar } from './FeatureControls';
import type { StarboardConfig as SBConfig } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: {
    title: '⭐ Starboard — síň slávy',
    sub: 'Zprávy, které dostanou dost hvězdiček, bot přepošle do vybraného kanálu. Když hvězdičky ubudou pod práh, příspěvek zase zmizí.',
    master: 'Starboard zapnutý',
    masterHint: 'Hlavní vypínač — bez něj bot reakce ignoruje.',
    channel: 'Kanál síně slávy',
    channelHint: 'Sem bot posílá oceněné zprávy. Reakce přímo v tomto kanálu se nepočítají.',
    pick: '— vyber kanál —',
    emoji: 'Emoji reakce',
    emojiHint: 'Kterou reakcí se hlasuje. Výchozí ⭐, jde použít i vlastní emoji serveru (<:nazev:id>).',
    threshold: 'Potřebný počet reakcí',
    thresholdHint: 'Kolik hvězdiček zpráva potřebuje, aby se dostala do síně slávy.',
    allowSelf: 'Počítat hvězdu od autora',
    allowSelfHint: 'Když je vypnuto, hvězdička od autora zprávy se nepočítá (doporučeno).',
    ignored: 'Ignorované kanály',
    ignoredHint: 'Zprávy z těchto kanálů se do síně slávy nikdy nedostanou. NSFW kanály jsou ignorované vždy.',
    noChannels: 'Žádné textové kanály.',
    save: 'Uložit starboard', saving: 'Ukládám…',
  },
  en: {
    title: '⭐ Starboard — hall of fame',
    sub: 'Messages that collect enough stars get reposted to the chosen channel. If stars drop below the threshold, the post disappears again.',
    master: 'Starboard enabled',
    masterHint: 'Master switch — without it the bot ignores reactions.',
    channel: 'Hall of fame channel',
    channelHint: 'Where the bot posts celebrated messages. Reactions inside this channel do not count.',
    pick: '— pick a channel —',
    emoji: 'Reaction emoji',
    emojiHint: 'Which reaction counts as a vote. Default ⭐; a custom server emoji works too (<:name:id>).',
    threshold: 'Required reactions',
    thresholdHint: 'How many stars a message needs to enter the hall of fame.',
    allowSelf: 'Count the author’s star',
    allowSelfHint: 'When off, the message author’s own star does not count (recommended).',
    ignored: 'Ignored channels',
    ignoredHint: 'Messages from these channels never reach the hall of fame. NSFW channels are always ignored.',
    noChannels: 'No text channels.',
    save: 'Save starboard', saving: 'Saving…',
  },
} as const;

const DEFAULTS: SBConfig = { enabled: false, channelId: null, emoji: '⭐', threshold: 3, allowSelf: false, ignoredChannelIds: [] };

export function StarboardConfig({
  guildId, initial, textChannels, lang,
}: {
  guildId: string;
  initial: SBConfig | undefined;
  textChannels: { id: string; name: string }[];
  lang: Locale;
}) {
  const t = T[lang];
  const [sb, setSb] = useState<SBConfig>({ ...DEFAULTS, ...(initial ?? {}), ignoredChannelIds: initial?.ignoredChannelIds ?? [] });
  const [status, setStatus] = useState<FeatureResult | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<SBConfig>) => setSb((s) => ({ ...s, ...patch }));

  const save = () =>
    startTransition(async () => {
      setStatus(await saveStarboard(guildId, sb));
    });

  return (
    <div className="space-y-6">
      <div className="card card-toned space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">{t.title}</h2>
          <p className="mt-1 text-sm text-slate-400">{t.sub}</p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div>
            <div className="text-sm font-medium text-slate-200">{t.master}</div>
            <div className="text-xs text-slate-500">{t.masterHint}</div>
          </div>
          <Toggle on={sb.enabled} onChange={(v) => set({ enabled: v })} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.channel} hint={t.channelHint}>
            <ResourceSelect value={sb.channelId??''} onChange={v=>set({channelId:v||null})} options={textChannels} label={t.channel} placeholder={t.pick} prefix="#"/>
          </Field>
          <Field label={t.emoji} hint={t.emojiHint}>
            <input value={sb.emoji} onChange={(e) => set({ emoji: e.target.value })} maxLength={64} className="input-base w-full" placeholder="⭐" />
          </Field>
          <Field label={t.threshold} hint={t.thresholdHint}>
            <NumInput value={sb.threshold} onChange={(v) => set({ threshold: v })} min={1} max={100} />
          </Field>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div>
              <div className="text-sm font-medium text-slate-200">{t.allowSelf}</div>
              <div className="text-xs text-slate-500">{t.allowSelfHint}</div>
            </div>
            <Toggle on={sb.allowSelf} onChange={(v) => set({ allowSelf: v })} />
          </div>
        </div>

        <Field label={t.ignored} hint={t.ignoredHint}>
          <ChipMultiSelect
            options={textChannels}
            selected={sb.ignoredChannelIds}
            onChange={(v) => set({ ignoredChannelIds: v })}
            empty={t.noChannels}
            prefix="#"
          />
        </Field>
      </div>

      <SaveBar onDiscard={value=>{setSb(value);setStatus(null);}} value={sb} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
