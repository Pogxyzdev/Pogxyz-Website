'use client';

import { useEffect, useState, useId, type ReactNode } from 'react';
import { ResourceSelect } from '@/components/ResourceSelect';
import Image from 'next/image';
import { useActionState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { SettingsSaveForm } from '@/components/SettingsSaveForm';
import { saveConfig, type SaveState } from './actions';
import { toast } from '@/components/Toaster';
import type { GuildConfig, AutoAction } from '@/lib/redis';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import { DICT, type Locale } from '@/lib/i18n';
import {
  IconShield, IconTicket, IconTerminal, IconUserPlus, IconUserMinus, IconBadgeCheck, IconSave,
  IconGlobe, IconChevronDown, IconHash, IconMessage, IconTag, IconX, IconPlus, IconZap,
} from '@/components/icons';

type Props = {
  guildId: string;
  config: GuildConfig | null;
  textChannels: SimpleChannel[];
  categories: SimpleChannel[];
  roles: SimpleRole[];
  lang: Locale;
  /** core = moderace/prefix, tickets = ticket systém, welcome = uvítání/rozloučení/autorole */
  mode: 'core' | 'tickets' | 'welcome';
  guildName: string;
  botAvatar?: string | null;
};

// Barevné tóny sekcí — horní proužek + ikona
const TONES = {
  rose: { from: '#fb7185', text: 'text-rose-300', bg: 'bg-rose-500/15', ring: 'ring-rose-400/30' },
  emerald: { from: '#34d399', text: 'text-emerald-300', bg: 'bg-emerald-500/15', ring: 'ring-emerald-400/30' },
  sky: { from: '#38bdf8', text: 'text-sky-300', bg: 'bg-sky-500/15', ring: 'ring-sky-400/30' },
  amber: { from: '#facc15', text: 'text-accent-300', bg: 'bg-accent-400/15', ring: 'ring-accent-400/30' },
  violet: { from: '#a37af9', text: 'text-brand-300', bg: 'bg-brand-500/15', ring: 'ring-brand-400/30' },
  fuchsia: { from: '#e879f9', text: 'text-fuchsia-300', bg: 'bg-fuchsia-500/15', ring: 'ring-fuchsia-400/30' },
} as const;

function Section({
  tone, icon, title, intro, delay = 0, children,
}: {
  tone: keyof typeof TONES; icon: ReactNode; title: string; intro?: string; delay?: number; children: ReactNode;
}) {
  const t = TONES[tone];
  const [open, setOpen] = useState(true);
  const contentId = useId();
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className="settings-section card-toned"
      style={{ '--tone-from': t.from } as React.CSSProperties}
    >
      <div className="settings-section-heading flex items-start gap-3.5">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${t.bg} ${t.text} ring-1 ${t.ring}`}>
          {icon}
        </span>
        <div>
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          {intro && <p className="mt-0.5 text-sm text-slate-400">{intro}</p>}
        </div>
      </div>
      <button type="button" className="settings-collapse" aria-label={title} aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(v => !v)}><motion.span animate={{ rotate: open ? 180 : 0 }}><IconChevronDown width={16} height={16}/></motion.span></button>
      <motion.div id={contentId} initial={false} animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }} className="settings-section-body" style={{ visibility: open ? 'visible' : 'hidden' }} onInvalidCapture={(event) => { const field = event.target as HTMLElement; setOpen(true); requestAnimationFrame(() => field.focus()); }}><div className="pt-5">{children}</div></motion.div>
    </motion.section>
  );
}

function SelectField({
  label, hint, name, options, defaultValue, placeholder,
}: {
  label: string; hint?: string; name: string;
  options: { id: string; name: string }[];
  defaultValue?: string | null; placeholder: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-slate-200">{label}</label>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <ResourceSelect id={name} name={name} defaultValue={defaultValue ?? ''} options={options} label={label} placeholder={placeholder} prefix={/role/i.test(name) ? '@' : '#'}/>
    </div>
  );
}

/** Animovaný přepínač. Vždy posílá hodnotu (on/off) přes skryté pole. */
function Toggle({
  name, on, onChange, label, labelOn, labelOff,
}: {
  name: string; on: boolean; onChange: (v: boolean) => void; label: string; labelOn: string; labelOff: string;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="flex items-center gap-3">
      <input type="hidden" name={name} value={on ? 'on' : 'off'} />
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={`setting-switch relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-white/15'}`}
      >
        <motion.span
          className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow"
          animate={{ x: on ? 20 : 0 }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 32 }}
        />
      </button>
      <span className={`text-sm font-semibold ${on ? 'text-emerald-300' : 'text-slate-500'}`}>{on ? labelOn : labelOff}</span>
    </div>
  );
}

/** Zjednodušené vykreslení Discord markdownu (**tučné**) pro náhled. */
function renderBold(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i} className="font-semibold text-white">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>,
  );
}

const PH_KEYS = ['{user}', '{username}', '{server}', '{count}'] as const;

function MessageEditor({
  name, label, hint, defaultTemplate, initial, guildName, botAvatar, lang,
}: {
  name: string; label: string; hint: string; defaultTemplate: string;
  initial: string; guildName: string; botAvatar?: string | null; lang: Locale;
}) {
  const t = DICT[lang].dash;
  const [value, setValue] = useState(initial);
  const phHints: Record<(typeof PH_KEYS)[number], string> = {
    '{user}': t.phUser, '{username}': t.phUsername, '{server}': t.phServer, '{count}': t.phCount,
  };

  const template = value.trim() || defaultTemplate;
  const previewText = template
    .replaceAll('{user}', lang === 'cs' ? '@NovýČlen' : '@NewMember')
    .replaceAll('{username}', lang === 'cs' ? 'NovýČlen' : 'NewMember')
    .replaceAll('{server}', guildName)
    .replaceAll('{count}', '128');

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <label htmlFor={name} className="block text-sm font-medium text-slate-200">{label}</label>
        <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
        <textarea
          id={name}
          name={name}
          value={value}
          maxLength={500}
          rows={4}
          onChange={(e) => setValue(e.target.value)}
          placeholder={defaultTemplate}
          className="input-base mt-2 resize-y font-mono text-[13px] leading-relaxed"
        />
        <p className="mt-2 text-xs text-slate-500">{t.placeholders}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {PH_KEYS.map((ph) => (
            <button
              key={ph}
              type="button"
              onClick={() => setValue((v) => (v + (v && !v.endsWith(' ') ? ' ' : '') + ph).slice(0, 500))}
              title={phHints[ph]}
              className="cursor-pointer rounded-lg border border-brand-400/25 bg-brand-500/10 px-2 py-1 font-mono text-xs text-brand-200 transition-colors hover:border-brand-400/60 hover:bg-brand-500/25"
            >
              {ph}
            </button>
          ))}
        </div>
      </div>

      <MessagePreview lang={lang} botAvatar={botAvatar} text={previewText} />
    </div>
  );
}

/** Náhled ve stylu Discord zprávy. */
function MessagePreview({ lang, botAvatar, text }: { lang: Locale; botAvatar?: string | null; text: string }) {
  const t = DICT[lang].dash;
  return (
    <div>
      <span className="block text-sm font-medium text-slate-200">{t.preview}</span>
      <div className="mt-2 rounded-xl border border-white/10 bg-[#313338] p-4">
        <div className="flex gap-3">
          {botAvatar ? (
            <Image src={botAvatar} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full" unoptimized />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">P</span>
          )}
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-white">Pogxyz</span>
              <span className="rounded bg-[#5865F2] px-1 py-px text-[10px] font-semibold uppercase text-white">✓ App</span>
              <span className="text-xs text-slate-400">{t.previewToday} 12:00</span>
            </div>
            <div className="mt-1.5 whitespace-pre-wrap rounded-r-lg border-l-4 border-brand-400 bg-[#2b2d31] px-3 py-2.5 text-sm leading-relaxed text-slate-200">
              {renderBold(text)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Editor prahů auto-eskalace varování → serializuje do skrytého JSON pole. */
function ModAutoActions({ initial, lang }: { initial: AutoAction[]; lang: Locale }) {
  const t = DICT[lang].dash;
  const [rows, setRows] = useState<AutoAction[]>(initial);
  const update = (i: number, patch: Partial<AutoAction>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const add = () => {
    if (rows.length >= 10) return;
    const nextWarns = Math.min(50, (rows[rows.length - 1]?.warns ?? 0) + 3 || 3);
    setRows([...rows, { warns: nextWarns, action: 'mute', durationMin: 60 }]);
  };
  const serialized = JSON.stringify(
    rows.map((r) => (r.action === 'mute' ? { warns: r.warns, action: r.action, durationMin: r.durationMin ?? 60 } : { warns: r.warns, action: r.action })),
  );

  return (
    <div>
      <input type="hidden" name="moderationAutoActions" value={serialized} />
      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {rows.map((r, i) => (
            <motion.div key={i} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-ink-800/50 p-2.5">
              <span className="text-sm text-slate-400">{t.atWord}</span>
              <input type="number" min={1} max={50} value={r.warns} onChange={(e) => update(i, { warns: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} className="input-base w-16 !py-1.5 text-center" />
              <span className="text-sm text-slate-400">{t.warnsWord} →</span>
              <select value={r.action} onChange={(e) => update(i, { action: e.target.value as AutoAction['action'] })} className="input-base w-auto cursor-pointer !py-1.5">
                <option value="mute">🔇 {t.actMute}</option>
                <option value="kick">👢 {t.actKick}</option>
                <option value="ban">🔨 {t.actBan}</option>
              </select>
              {r.action === 'mute' && (
                <span className="flex items-center gap-1.5">
                  <input type="number" min={1} max={40320} value={r.durationMin ?? 60} onChange={(e) => update(i, { durationMin: Math.max(1, Math.min(40320, Number(e.target.value) || 60)) })} className="input-base w-20 !py-1.5 text-center" />
                  <span className="text-sm text-slate-400">{t.minutesWord}</span>
                </span>
              )}
              <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300">
                <IconX width={14} height={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {rows.length === 0 && <p className="mt-1 text-sm text-slate-500">{t.noThresholds}</p>}
      <button type="button" onClick={add} disabled={rows.length >= 10} className="btn-ghost mt-3 !px-3 !py-2 text-sm disabled:opacity-40">
        <IconPlus width={14} height={14} />
        {t.addThreshold}
      </button>
    </div>
  );
}

export function SettingsForm({ guildId, config, textChannels, categories, roles, lang, mode, guildName, botAvatar }: Props) {
  const t = DICT[lang].dash;
  const action = saveConfig.bind(null, guildId);
  const [state, formAction] = useActionState<SaveState, FormData>(action, null);

  useEffect(() => {
    if (state) state.ok ? toast.success(state.message) : toast.error(state.message);
  }, [state]);

  // Ticket zapnutí — bot bere neuvedeno jako zapnuto, takže default true.
  const [ticketsOn, setTicketsOn] = useState(config?.ticketsEnabled !== false);
  const [botLang, setBotLang] = useState<'cs' | 'en'>(config?.botLang === 'en' ? 'en' : 'cs');
  const [ticketWelcome, setTicketWelcome] = useState(config?.ticketWelcome ?? '');

  return (
    <SettingsSaveForm action={formAction} result={state} lang={lang}>
      {mode === 'core' && (
        <>
          <Section tone="violet" icon={<IconGlobe width={20} height={20}/>} title={t.langSection} intro={t.langHint}>
            <input type="hidden" name="botLang" value={botLang} />
            <div className="flex flex-wrap gap-3">
              {([['cs', `🇨🇿 ${t.langCs}`], ['en', `🇬🇧 ${t.langEn}`]] as const).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setBotLang(code)}
                  aria-pressed={botLang === code}
                  className={`setting-language-option cursor-pointer rounded-xl border px-5 py-3 text-sm font-semibold transition-[border-color,background-color,transform] duration-[180ms] [transition-timing-function:var(--ease-out)] active:scale-[0.97] ${
                    botLang === code
                      ? 'border-brand-400/60 bg-brand-500/20 text-white shadow-glow-sm'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </Section>

          <Section tone="rose" icon={<IconShield width={20} height={20} />} title={t.modSection}>
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField label={t.modlog} hint={t.modlogHint} name="modLogChannelId" options={textChannels} defaultValue={config?.modLogChannelId} placeholder={t.pickChannel} />
              <SelectField label={t.modrole} hint={t.modroleHint} name="moderatorRoleId" options={roles} defaultValue={config?.moderatorRoleId} placeholder={t.pickRole} />
            </div>
          </Section>

          <Section tone="amber" icon={<IconZap width={20} height={20} />} title={t.modAutoSection} intro={t.modAutoIntro} delay={0.06}>
            <ModAutoActions initial={config?.moderation?.autoActions ?? []} lang={lang} />
          </Section>

          <Section tone="sky" icon={<IconTerminal width={20} height={20} />} title={t.prefixSection} delay={0.12}>
            <div className="max-w-xs">
              <label htmlFor="prefix" className="block text-sm font-medium text-slate-200">{t.prefixLabel}</label>
              <p className="mt-0.5 text-xs text-slate-500">{t.prefixHint}</p>
              <input id="prefix" name="prefix" defaultValue={config?.prefix ?? ''} placeholder="!" maxLength={5} pattern="\S{1,5}" className="input-base mt-2 font-mono" />
            </div>
          </Section>
        </>
      )}

      {mode === 'tickets' && (
        <>
          <Section tone="emerald" icon={<IconTicket width={20} height={20} />} title={t.ticketEnableLabel} intro={t.ticketEnableHint}>
            <Toggle name="ticketsEnabled" on={ticketsOn} onChange={setTicketsOn} label={t.ticketEnableLabel} labelOn={t.ticketOn} labelOff={t.ticketOff} />
            <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-400">{t.ticketClaimNote}</p>
          </Section>

          {/* Zbytek nastavení ztlumíme, když je systém vypnutý */}
          <div className={ticketsOn ? '' : 'pointer-events-none opacity-50 transition-opacity'}>
            <div className="space-y-6">
              <Section tone="sky" icon={<IconTag width={20} height={20} />} title={t.ticketBasics} intro={t.ticketBasicsIntro} delay={0.06}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <SelectField label={t.ticketCat} hint={t.ticketCatHint} name="ticketCategoryId" options={categories} defaultValue={config?.ticketCategoryId} placeholder={t.pickCategory} />
                  <SelectField label={t.supportRole} hint={t.supportRoleHint} name="ticketSupportRole" options={roles} defaultValue={config?.ticketSupportRole} placeholder={t.pickRole} />
                  <SelectField label={t.ticketLog} hint={t.ticketLogHint} name="ticketLogChannelId" options={textChannels} defaultValue={config?.ticketLogChannelId} placeholder={t.pickChannel} />
                </div>
              </Section>

              <Section tone="violet" icon={<IconMessage width={20} height={20} />} title={t.ticketMsgSection} intro={t.ticketMsgIntro} delay={0.12}>
                <div className="grid gap-5 lg:grid-cols-2">
                  <div>
                    <label htmlFor="ticketWelcome" className="block text-sm font-medium text-slate-200">{t.ticketWelcomeLabel}</label>
                    <p className="mt-0.5 text-xs text-slate-500">{t.ticketWelcomeHint}</p>
                    <textarea
                      id="ticketWelcome"
                      name="ticketWelcome"
                      value={ticketWelcome}
                      maxLength={500}
                      rows={4}
                      onChange={(e) => setTicketWelcome(e.target.value)}
                      placeholder={t.ticketWelcomeDefault}
                      className="input-base mt-2 resize-y text-[13px] leading-relaxed"
                    />
                  </div>
                  <MessagePreview lang={lang} botAvatar={botAvatar} text={`🎫 **Ticket #A1B2C3**\n\n${ticketWelcome.trim() || t.ticketWelcomeDefault}`} />
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  {t.ticketPanelTip} <code className="rounded bg-white/5 px-1.5 py-0.5 text-brand-200">/ticket-panel</code>
                </p>
              </Section>
            </div>
          </div>
        </>
      )}

      {mode === 'welcome' && (
        <>
          <Section tone="amber" icon={<IconUserPlus width={20} height={20} />} title={t.welcomeSection} intro={t.welcomeIntro}>
            <div className="space-y-5">
              <div className="max-w-sm">
                <SelectField label={t.welcomeChannel} hint={t.welcomeChannelHint} name="welcomeChannelId" options={textChannels} defaultValue={config?.welcomeChannelId} placeholder={t.pickChannel} />
              </div>
              <MessageEditor name="welcomeMessage" label={t.welcomeMsgLabel} hint={t.welcomeMsgHint} defaultTemplate={t.welcomeDefault} initial={config?.welcomeMessage ?? ''} guildName={guildName} botAvatar={botAvatar} lang={lang} />
            </div>
          </Section>

          <Section tone="violet" icon={<IconUserMinus width={20} height={20} />} title={t.leaveSection} intro={t.leaveIntro} delay={0.06}>
            <div className="space-y-5">
              <div className="max-w-sm">
                <SelectField label={t.leaveChannel} hint={t.leaveChannelHint} name="leaveChannelId" options={textChannels} defaultValue={config?.leaveChannelId} placeholder={t.pickChannel} />
              </div>
              <MessageEditor name="leaveMessage" label={t.leaveMsgLabel} hint={t.welcomeMsgHint} defaultTemplate={t.leaveDefault} initial={config?.leaveMessage ?? ''} guildName={guildName} botAvatar={botAvatar} lang={lang} />
            </div>
          </Section>

          <Section tone="fuchsia" icon={<IconBadgeCheck width={20} height={20} />} title={t.autoroleSection} intro={t.autoroleIntro} delay={0.12}>
            <div className="max-w-sm">
              <SelectField label={t.autoroleLabel} hint={t.autoroleHint} name="autoroleId" options={roles} defaultValue={config?.autoroleId} placeholder={t.pickRole} />
            </div>
          </Section>
        </>
      )}

    </SettingsSaveForm>
  );
}
