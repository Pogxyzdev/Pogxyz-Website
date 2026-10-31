'use client';

import { useContext, useEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IconCheck, IconSave, IconMinus, IconPlus } from '@/components/icons';
import { useSaveVisibility } from '@/components/useSaveVisibility';
import { toast } from '@/components/Toaster';

import { ResourceSelect, SelectionLocale } from '@/components/ResourceSelect';

// Sdílené ovládací prvky pro konfigurační panely (Automod, Leveling).

export function Toggle({ on, onChange, label, disabled = false }: { on: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  const reducedMotion = useReducedMotion();
  const cs = useContext(SelectionLocale) === 'cs';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label ?? (cs ? 'Přepnout funkci' : 'Toggle feature')}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="setting-switch pog-switch"
      data-on={on}
    >
      <motion.span className="pog-switch-knob" animate={{ x: on ? 18 : 0 }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 34 }}>
        <IconCheck width={11} height={11} aria-hidden className="pog-switch-check" />
      </motion.span>
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="pog-field">
      <label className="pog-field-label">{label}</label>
      {hint && <p className="pog-field-hint">{hint}</p>}
      <div className="pog-field-control">{children}</div>
    </div>
  );
}

/** Karta sekce nastavení s hlavičkou (ikona, nadpis, popis, odznak, akce). */
export function Section({ icon, title, description, badge, actions, children, tone }: {
  icon?: ReactNode; title: string; description?: string; badge?: ReactNode; actions?: ReactNode; children: ReactNode; tone?: 'default' | 'accent';
}) {
  return (
    <section className="pog-section" data-tone={tone ?? 'default'}>
      <header className="pog-section-head">
        {icon && <span className="pog-section-icon" aria-hidden>{icon}</span>}
        <div className="pog-section-title">
          <h2>{title}{badge && <span className="pog-section-badge">{badge}</span>}</h2>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="pog-section-actions">{actions}</div>}
      </header>
      <div className="pog-section-body">{children}</div>
    </section>
  );
}

/** Řádek nastavení: popisek vlevo, ovládací prvek vpravo (na mobilu pod sebou). */
export function SettingRow({ title, description, control, children, stacked = false }: { title: string; description?: string; control?: ReactNode; children?: ReactNode; stacked?: boolean }) {
  return (
    <div className="pog-row" data-stacked={stacked}>
      <div className="pog-row-copy">
        <div className="pog-row-title">{title}</div>
        {description && <div className="pog-row-desc">{description}</div>}
      </div>
      {control && <div className="pog-row-control">{control}</div>}
      {children && <div className="pog-row-extra">{children}</div>}
    </div>
  );
}

/** Řádek s přepínačem — nejčastější typ nastavení. */
export function SwitchRow({ title, description, on, onChange }: { title: string; description?: string; on: boolean; onChange: (v: boolean) => void }) {
  return <SettingRow title={title} description={description} control={<Toggle on={on} onChange={onChange} label={title} />} />;
}

/** Segmentový přepínač pro 2–5 voleb (místo selectu). */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="pog-segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} data-active={value === o.value} onClick={() => onChange(o.value)}>
          {o.icon && <span aria-hidden>{o.icon}</span>}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Malý stavový odznak (Zapnuto / Vypnuto / počet…). */
export function StatusPill({ on, children }: { on: boolean; children: ReactNode }) {
  return <span className="pog-pill" data-on={on}><span className="pog-pill-dot" aria-hidden />{children}</span>;
}

/** Řádek s přepínačem pravidla + volitelnou hodnotou vpravo. */
export function RuleRow({
  icon, title, desc, on, onToggle, right,
}: {
  icon: ReactNode; title: string; desc: string; on: boolean; onToggle: (v: boolean) => void; right?: ReactNode;
}) {
  return (
    <div className="setting-rule-row pog-rule" data-enabled={on}>
      <span className="pog-rule-icon">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="pog-row-title">{title}</div>
        <div className="pog-row-desc">{desc}</div>
      </div>
      {on && right}
      <Toggle on={on} onChange={onToggle} label={title} />
    </div>
  );
}

/** Číselné pole se šipkami −/+ (stepper). */
export function NumInput({ value, onChange, min = 0, max = 999, step = 1, suffix, className = '', label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; className?: string; label?: string }) {
  const cs = useContext(SelectionLocale) === 'cs';
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  // Starší panely posílají šířku pro holé <input> (!w-24…); stepper si šířku řídí sám.
  const wrapperClass = className.split(/\s+/).filter((c) => c && !/^!?(w|min-h)-/.test(c)).join(' ');
  return (
    <div className={`pog-stepper ${wrapperClass}`}>
      <button type="button" onClick={() => onChange(clamp(value - step))} disabled={value <= min} aria-label={cs ? 'Snížit' : 'Decrease'}><IconMinus width={14} height={14} /></button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
      />
      {suffix && <span className="pog-stepper-suffix">{suffix}</span>}
      <button type="button" onClick={() => onChange(clamp(value + step))} disabled={value >= max} aria-label={cs ? 'Zvýšit' : 'Increase'}><IconPlus width={14} height={14} /></button>
    </div>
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
