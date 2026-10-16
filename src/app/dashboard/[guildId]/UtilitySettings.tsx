'use client';

import { useState, useTransition } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IconClock, IconSave, IconUsers } from '@/components/icons';
import type { Locale } from '@/lib/i18n';
import type { UtilityConfig } from '@/lib/redis';
import { saveUtilities, type FeatureResult } from './mod-actions';

type Settings = { remindersEnabled: boolean; afkEnabled: boolean };

const copy = {
  cs: {
    title: 'Užitečné funkce',
    description: 'Funkce zapneš pro celý server. Dostupnost jednotlivých příkazů a povolené role nastavíš níže.',
    reminders: 'Osobní připomínky',
    remindersDetail: 'Členové mohou používat /remind. Připomínky zůstávají uložené i po restartu.',
    afk: 'Stav AFK',
    afkDetail: 'Členové mohou používat /afk. Ostatní se při zmínce dozvědí, že jsou pryč.',
    on: 'Zapnuto', off: 'Vypnuto',
    save: 'Uložit funkce', saving: 'Ukládám…', discard: 'Zrušit změny',
  },
  en: {
    title: 'Useful features',
    description: 'Enable features for the whole server. Set command availability and allowed roles below.',
    reminders: 'Personal reminders',
    remindersDetail: 'Members can use /remind. Reminders persist through bot restarts.',
    afk: 'AFK status',
    afkDetail: 'Members can use /afk. Others are notified of their absence when mentioning them.',
    on: 'Enabled', off: 'Disabled',
    save: 'Save features', saving: 'Saving…', discard: 'Discard changes',
  },
} as const;

const normalize = (config?: UtilityConfig): Settings => ({
  remindersEnabled: config?.remindersEnabled !== false,
  afkEnabled: config?.afkEnabled !== false,
});

export function UtilitySettings({ guildId, initial, lang }: { guildId: string; initial?: UtilityConfig; lang: Locale }) {
  const t = copy[lang];
  const reducedMotion = useReducedMotion();
  const [saved, setSaved] = useState<Settings>(() => normalize(initial));
  const [draft, setDraft] = useState<Settings>(() => normalize(initial));
  const [status, setStatus] = useState<FeatureResult | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = draft.remindersEnabled !== saved.remindersEnabled || draft.afkEnabled !== saved.afkEnabled;

  const change = (key: keyof Settings, enabled: boolean) => {
    setDraft((current) => ({ ...current, [key]: enabled }));
    setStatus(null);
  };
  const save = () => {
    const next = { ...draft };
    startTransition(async () => {
      const result = await saveUtilities(guildId, next);
      setStatus(result);
      if (result.ok) setSaved(next);
    });
  };

  const entries = [
    { key: 'remindersEnabled', name: t.reminders, description: t.remindersDetail, icon: IconClock, command: '/remind' },
    { key: 'afkEnabled', name: t.afk, description: t.afkDetail, icon: IconUsers, command: '/afk' },
  ] as const;

  return <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-white">{t.title}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-300">{t.description}</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {entries.map((item) => {
        const Icon = item.icon;
        const on = draft[item.key];
        return <div key={item.key} className={`flex min-w-0 items-start gap-3 rounded-xl border p-3.5 transition-colors ${on ? 'border-brand-400/30 bg-brand-500/[0.06]' : 'border-white/10 bg-ink-900/50'}`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-brand-200 ring-1 ring-brand-400/25" aria-hidden="true"><Icon width={18} height={18} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white">{item.name}</div>
            <div className="mt-0.5 font-mono text-xs text-brand-200">{item.command}</div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.description}</p>
          </div>
          <button type="button" role="switch" aria-label={item.name} aria-checked={on} disabled={pending} onClick={() => change(item.key, !on)} className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300 disabled:cursor-wait disabled:opacity-60 ${on ? 'bg-brand-500' : 'bg-white/20'}`}>
            <motion.span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ x: on ? 20 : 0 }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 32 }} />
            <span className="sr-only">{on ? t.on : t.off}</span>
          </button>
        </div>;
      })}
    </div>
    {(dirty || status) && <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
      {dirty && <>
        <button type="button" onClick={() => { setDraft(saved); setStatus(null); }} disabled={pending} className="btn-ghost">{t.discard}</button>
        <button type="button" onClick={save} disabled={pending} className="btn-primary disabled:opacity-60"><IconSave width={16} height={16} />{pending ? t.saving : t.save}</button>
      </>}
      {status && <span role="status" className={`text-sm ${status.ok ? 'text-emerald-300' : 'text-red-300'}`}>{status.message}</span>}
    </div>}
  </section>;
}
