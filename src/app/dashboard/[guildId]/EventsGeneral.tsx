'use client';

import { useState, useTransition } from 'react';
import { motion } from 'motion/react';
import { saveEventsPrefixAction } from './events-actions';
import { SaveBar } from './FeatureControls';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: {
    title: '⌨️ Prefix příkazy',
    sub: 'Herní textové příkazy Pogxyz — napíšeš je rovnou do chatu. Výchozí prefix je „e!", tady si ho můžeš změnit.',
    label: 'Prefix', hint: '1–5 znaků bez mezer. Prázdné pole = výchozí „e!".',
    preview: 'Náhled', cmds: 'Dostupné příkazy',
    save: '💾 Uložit prefix', saving: 'Ukládám…',
    intentNote: 'Prefix příkazy fungují, jen když má bot v Discord Developer Portálu zapnutý „Message Content Intent". Slash příkazy (/) fungují vždy.',
  },
  en: {
    title: '⌨️ Prefix commands',
    sub: 'Pogxyz game text commands — typed right into chat. The default prefix is "e!", you can change it here.',
    label: 'Prefix', hint: '1–5 characters, no spaces. Empty = default "e!".',
    preview: 'Preview', cmds: 'Available commands',
    save: '💾 Save prefix', saving: 'Saving…',
    intentNote: 'Prefix commands only work when the bot has "Message Content Intent" enabled in the Discord Developer Portal. Slash (/) commands always work.',
  },
} as const;

const CMDS = ['ping', 'help', 'balance', 'daily', 'top'];

export function EventsGeneral({ guildId, initialPrefix, lang }: { guildId: string; initialPrefix: string | null; lang: Locale }) {
  const t = T[lang];
  const [prefix, setPrefix] = useState(initialPrefix ?? '');
  const [pending, startTransition] = useTransition();
  const [status,setStatus]=useState<{ok:boolean;message:string}|null>(null);
  const effective = prefix.trim() || 'e!';

  const save = () =>
    startTransition(async () => {
      const r = await saveEventsPrefixAction(guildId, prefix.trim());
      setStatus(r);
    });

  return (
    <div className="card card-toned max-w-3xl space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-white">{t.title}</h2>
        <p className="mt-1 text-sm text-slate-400">{t.sub}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
        <div>
          <label className="block text-sm font-medium text-slate-200">{t.label}</label>
          <p className="mt-0.5 text-xs text-slate-500">{t.hint}</p>
          <input
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="e!"
            maxLength={5}
            pattern="\S{1,5}"
            className="input-base mt-2 font-mono text-center text-lg"
          />
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.preview}</div>
          <div className="mt-2 rounded-xl border border-white/10 bg-[#313338] p-3.5">
            <div className="flex items-center gap-2 text-sm">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-600 text-[9px] font-bold text-white" aria-hidden>Ty</span>
              <motion.code key={effective} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="font-mono text-[13px] text-[#dbdee1]">
                {effective}daily
              </motion.code>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-[#949ba4]">
              <span aria-hidden>🎉</span> Pogxyz → 📅 {lang === 'cs' ? 'Denní odměna!' : 'Daily reward!'}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {CMDS.map((c) => (
              <code key={c} className="rounded-lg bg-brand-500/10 px-2 py-1 font-mono text-[11px] text-brand-200 ring-1 ring-brand-400/20">
                {effective}{c}
              </code>
            ))}
          </div>
        </div>
      </div>

      <p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-2.5 text-xs text-amber-200/90">⚠️ {t.intentNote}</p>

      <SaveBar onDiscard={value=>{setPrefix(value);setStatus(null);}} value={prefix} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status}/>
    </div>
  );
}
