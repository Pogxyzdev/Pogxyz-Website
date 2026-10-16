'use client';

import { useContext, useEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IconCheck, IconSave } from '@/components/icons';
import { useSaveVisibility } from '@/components/useSaveVisibility';
import { toast } from '@/components/Toaster';

import { ResourceSelect, SelectionLocale } from '@/components/ResourceSelect';

// Sdílené ovládací prvky pro konfigurační panely (Automod, Leveling).

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  const reducedMotion = useReducedMotion();
  const cs = useContext(SelectionLocale) === 'cs';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label ?? (cs ? 'Přepnout funkci' : 'Toggle feature')}
      onClick={() => onChange(!on)}
      className={`setting-switch relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-white/15'}`}
    >
      <motion.span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ x: on ? 20 : 0 }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 32 }} />
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-200">{label}</label>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** Řádek s přepínačem pravidla + volitelnou hodnotou vpravo. */
export function RuleRow({
  icon, title, desc, on, onToggle, right,
}: {
  icon: ReactNode; title: string; desc: string; on: boolean; onToggle: (v: boolean) => void; right?: ReactNode;
}) {
  return (
    <div className={`setting-rule-row flex flex-wrap items-center gap-3 rounded-xl border p-3 transition-colors ${on ? 'border-brand-400/30 bg-brand-500/[0.06]' : 'border-white/10 bg-white/[0.02]'}`} data-enabled={on}>
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 ${on ? 'bg-brand-500/15 text-brand-300 ring-brand-400/25' : 'bg-white/5 text-slate-400 ring-white/10'}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-slate-500">{desc}</div>
      </div>
      {on && right}
      <Toggle on={on} onChange={onToggle} label={title} />
    </div>
  );
}

export function NumInput({ value, onChange, min = 0, max = 999, className = '' }: { value: number; onChange: (v: number) => void; min?: number; max?: number; className?: string }) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || 0)))}
      className={`input-base w-20 !py-1.5 text-center ${className}`}
    />
  );
}

/** Multi-výběr rolí/kanálů jako přepínatelné čipy. */
export function ChipMultiSelect({
  options, selected, onChange, empty, prefix = '',
}: {
  options: { id: string; name: string }[]; selected: string[]; onChange: (v: string[]) => void; empty: string; prefix?: string;
}) {
  const cs = useContext(SelectionLocale) === 'cs';
  return <ResourceSelect options={options} selected={selected} onMultiChange={onChange} prefix={prefix} label={prefix === '@' ? (cs ? 'Výběr rolí' : 'Choose roles') : (cs ? 'Výběr kanálů' : 'Choose channels')} placeholder={options.length ? undefined : empty}/>;
}

/** Sticky lišta „Uložit" se stavovou hláškou + toastem (Sonner). */
export function SaveBar({ onSave, pending, saveLabel, savingLabel, status, value, onDiscard }: { value?: unknown; onDiscard?: (value: any) => void; onSave: () => void; pending: boolean; saveLabel: string; savingLabel: string; status: { ok: boolean; message: string } | null }) {
  const cs = useContext(SelectionLocale) === 'cs';
  const visibility = useSaveVisibility(value, pending, status);
  // Každý nový výsledek uložení vyskočí jako toast (bez blokování).
  const lastRef = useRef<{ ok: boolean; message: string } | null>(null);
  useEffect(() => {
    if (status && status !== lastRef.current) {
      lastRef.current = status;
      if (status.ok) toast.success(status.message);
      else toast.error(status.message);
    }
  }, [status]);

  if (!visibility.visible) return null;
  return (
    <div className="settings-savebar" data-dirty={visibility.dirty} aria-busy={pending}>
      <div className="settings-save-state" role="status" aria-live="polite">
        <span className="settings-save-state-icon" aria-hidden>{status?.ok && !visibility.dirty ? <IconCheck width={17} height={17}/> : <IconSave width={17} height={17}/>}</span>
        <span className="settings-save-state-copy"><strong>{pending ? savingLabel : visibility.dirty ? (cs ? 'Neuložené změny' : 'Unsaved changes') : status?.ok ? (cs ? 'Nastavení uloženo' : 'Settings saved') : (cs ? 'Připraveno' : 'Ready')}</strong><small>{status && (!visibility.dirty || !status.ok) ? status.message : value === undefined ? (cs ? 'Pošli připravený obsah na Discord.' : 'Send the prepared content to Discord.') : (cs ? 'Změny se projeví po uložení.' : 'Changes take effect after saving.')}</small></span>
      </div>
      <div className="settings-save-actions">
        {onDiscard && visibility.dirty && <button type="button" className="btn-ghost" disabled={pending} onClick={()=>onDiscard(visibility.discard())}>{cs?'Zrušit změny':'Discard changes'}</button>}
        <button type="button" onClick={()=>{visibility.capture();onSave();}} disabled={pending || (value !== undefined && !visibility.dirty)} className="btn-primary">
          {pending ? <span className="save-spinner" aria-hidden/> : <IconSave width={16} height={16} />}
          {pending ? savingLabel : saveLabel}
        </button>
      </div>
    </div>
  );
}
