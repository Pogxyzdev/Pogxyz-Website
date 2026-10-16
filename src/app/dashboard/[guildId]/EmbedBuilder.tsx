'use client';
import { ResourceSelect } from '@/components/ResourceSelect';

// Embed builder (à la Discohook): postav embed, koukni na živý Discord
// náhled a pošli ho botem do kanálu. Barvu vybírá react-colorful.

import { useState, useTransition } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { HexColorPicker } from 'react-colorful';
import { Field, SaveBar } from './FeatureControls';
import { sendEmbedAction } from './embed-actions';
import type { EmbedField } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

type Chan = { id: string; name: string };
const uid = () => Math.random().toString(36).slice(2, 9);

const T = {
  cs: {
    title: '📨 Embed builder',
    sub: 'Postav si embed přesně podle sebe a pošli ho botem do libovolného kanálu. Nikdo nedostane ping — embedy nepingují.',
    channel: 'Kanál',
    channelNone: '— vyber kanál —',
    color: 'Barva',
    eTitle: 'Nadpis',
    eDesc: 'Text',
    author: 'Autor (nahoře)',
    authorIcon: 'Ikonka autora (https URL)',
    thumb: 'Thumbnail (malý obrázek vpravo)',
    image: 'Velký obrázek',
    footer: 'Patička',
    footerIcon: 'Ikonka patičky (https URL)',
    fields: 'Pole (max 5)',
    fName: 'Název pole',
    fValue: 'Hodnota',
    inline: 'vedle sebe',
    addField: '+ Přidat pole',
    preview: 'Živý náhled',
    send: '📨 Odeslat na server',
    sending: 'Odesílám…',
  },
  en: {
    title: '📨 Embed builder',
    sub: 'Build an embed exactly your way and send it via the bot to any channel. Nobody gets pinged — embeds never ping.',
    channel: 'Channel',
    channelNone: '— pick a channel —',
    color: 'Color',
    eTitle: 'Title',
    eDesc: 'Description',
    author: 'Author (top)',
    authorIcon: 'Author icon (https URL)',
    thumb: 'Thumbnail (small right image)',
    image: 'Large image',
    footer: 'Footer',
    footerIcon: 'Footer icon (https URL)',
    fields: 'Fields (max 5)',
    fName: 'Field name',
    fValue: 'Value',
    inline: 'inline',
    addField: '+ Add field',
    preview: 'Live preview',
    send: '📨 Send to server',
    sending: 'Sending…',
  },
} as const;

type LocalField = EmbedField & { id: string };

export function EmbedBuilder({
  guildId,
  textChannels,
  botName,
  botAvatar,
  lang,
}: {
  guildId: string;
  textChannels: Chan[];
  botName: string;
  botAvatar: string | null;
  lang: Locale;
}) {
  const t = T[lang];
  const [channelId, setChannelId] = useState('');
  const [color, setColor] = useState('#8b5cf6');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorIconUrl, setAuthorIconUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [footerText, setFooterText] = useState('');
  const [footerIconUrl, setFooterIconUrl] = useState('');
  const [fields, setFields] = useState<LocalField[]>([]);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const send = () =>
    startTransition(async () => {
      setStatus(
        await sendEmbedAction(guildId, channelId, {
          color,
          title,
          description,
          authorName,
          authorIconUrl,
          thumbnailUrl,
          imageUrl,
          footerText,
          footerIconUrl,
          fields: fields.map(({ name, value, inline }) => ({ name, value, inline })),
        })
      );
    });

  const img = (u: string) => /^https:\/\/\S+$/.test(u);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-white">{t.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">{t.sub}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Levý sloupec — editor */}
        <div className="card space-y-4">
          <Field label={t.channel}>
            <ResourceSelect value={channelId} onChange={setChannelId} options={textChannels} label={t.channel} placeholder={t.channelNone} prefix="#"/>
          </Field>

          <div>
            <div className="text-sm font-medium text-slate-200">{t.color}</div>
            <div className="mt-2 flex flex-wrap items-start gap-4">
              <HexColorPicker color={color} onChange={setColor} style={{ width: 180, height: 140 }} />
              <div className="space-y-2">
                <input className="input-base w-28 font-mono" value={color} maxLength={7} onChange={(e) => setColor(e.target.value)} />
                <div className="flex gap-1.5">
                  {['#8b5cf6', '#5865f2', '#fbbf24', '#22c55e', '#ef4444', '#f97316'].map((c) => (
                    <button key={c} type="button" onClick={() => setColor(c)} className="h-6 w-6 cursor-pointer rounded-md ring-1 ring-white/15 transition-transform hover:scale-110 active:scale-95" style={{ backgroundColor: c }} aria-label={c} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <Field label={t.eTitle}>
            <input className="input-base" value={title} maxLength={256} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label={t.eDesc}>
            <textarea className="input-base min-h-[110px] resize-y" value={description} maxLength={4000} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.author}>
              <input className="input-base" value={authorName} maxLength={256} onChange={(e) => setAuthorName(e.target.value)} />
            </Field>
            <Field label={t.authorIcon}>
              <input className="input-base font-mono text-xs" value={authorIconUrl} maxLength={600} onChange={(e) => setAuthorIconUrl(e.target.value)} placeholder="https://…" />
            </Field>
            <Field label={t.thumb}>
              <input className="input-base font-mono text-xs" value={thumbnailUrl} maxLength={600} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="https://…" />
            </Field>
            <Field label={t.image}>
              <input className="input-base font-mono text-xs" value={imageUrl} maxLength={600} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" />
            </Field>
            <Field label={t.footer}>
              <input className="input-base" value={footerText} maxLength={2048} onChange={(e) => setFooterText(e.target.value)} />
            </Field>
            <Field label={t.footerIcon}>
              <input className="input-base font-mono text-xs" value={footerIconUrl} maxLength={600} onChange={(e) => setFooterIconUrl(e.target.value)} placeholder="https://…" />
            </Field>
          </div>

          <div>
            <div className="text-sm font-medium text-slate-200">{t.fields}</div>
            <div className="mt-2 space-y-2">
              {fields.map((f) => (
                <div key={f.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input className="input-base flex-1 !py-1.5" value={f.name} maxLength={256} placeholder={t.fName} onChange={(e) => setFields((l) => l.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)))} />
                    <label className="flex items-center gap-1.5 text-xs text-slate-400">
                      <input type="checkbox" checked={f.inline} onChange={(e) => setFields((l) => l.map((x) => (x.id === f.id ? { ...x, inline: e.target.checked } : x)))} />
                      {t.inline}
                    </label>
                    <button type="button" onClick={() => setFields((l) => l.filter((x) => x.id !== f.id))} className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300">✕</button>
                  </div>
                  <input className="input-base !py-1.5" value={f.value} maxLength={1024} placeholder={t.fValue} onChange={(e) => setFields((l) => l.map((x) => (x.id === f.id ? { ...x, value: e.target.value } : x)))} />
                </div>
              ))}
              {fields.length < 5 && (
                <button type="button" onClick={() => setFields((l) => [...l, { id: uid(), name: '', value: '', inline: false }])} className="btn-ghost w-full !py-2 text-xs">
                  {t.addField}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pravý sloupec — živý Discord náhled */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.preview}</div>
          <div className="mt-2 rounded-xl border border-white/10 bg-[#313338] p-4">
            <div className="flex items-center gap-2.5">
              {botAvatar ? (
                <Image src={botAvatar} alt="" width={36} height={36} className="h-9 w-9 rounded-full" unoptimized />
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white" aria-hidden>P</span>
              )}
              <span className="text-sm font-semibold text-[#f2f3f5]">{botName}</span>
              <span className="rounded bg-[#5865f2] px-1.5 py-px text-[9px] font-bold uppercase text-white">App</span>
            </div>
            <motion.div layout className="mt-2 max-w-lg overflow-hidden rounded-md bg-[#2b2d31]" style={{ borderLeft: `4px solid ${/^#[0-9a-f]{6}$/i.test(color) ? color : '#8b5cf6'}` }}>
              <div className="flex gap-4 p-3.5">
                <div className="min-w-0 flex-1">
                  {authorName && (
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#f2f3f5]">
                      {img(authorIconUrl) && <img src={authorIconUrl} alt="" className="h-5 w-5 rounded-full object-cover" />}
                      {authorName}
                    </div>
                  )}
                  {title && <div className="text-[15px] font-bold text-[#f2f3f5]">{title}</div>}
                  {description && <div className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#dbdee1]">{description}</div>}
                  {fields.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                      {fields.map((f) => (
                        <div key={f.id} className={f.inline ? 'min-w-[8rem] flex-1' : 'w-full'}>
                          <div className="text-xs font-bold text-[#f2f3f5]">{f.name || '…'}</div>
                          <div className="text-[13px] text-[#dbdee1]">{f.value || '…'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {img(imageUrl) && <img src={imageUrl} alt="" className="mt-3 max-h-64 w-full rounded-md object-cover" />}
                  {(footerText || img(footerIconUrl)) && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-[#949ba4]">
                      {img(footerIconUrl) && <img src={footerIconUrl} alt="" className="h-4 w-4 rounded-full object-cover" />}
                      {footerText}
                    </div>
                  )}
                </div>
                {img(thumbnailUrl) && <img src={thumbnailUrl} alt="" className="h-16 w-16 shrink-0 rounded-md object-cover" />}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <SaveBar onSave={send} pending={pending} saveLabel={t.send} savingLabel={t.sending} status={status} />
    </div>
  );
}
