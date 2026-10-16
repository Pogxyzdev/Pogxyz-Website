'use client';

import { useState, useTransition } from 'react';
import type { SimpleChannel } from '@/lib/discord';
import type { AntiRaidConfig as TAntiRaid } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { saveAntiRaid } from './mod-actions';
import { Field, NumInput, SaveBar, Toggle } from './FeatureControls';
import { IconAlert, IconClock, IconShield, IconUsers } from '@/components/icons';

const DEFAULT: TAntiRaid = {
  enabled: false,
  mode: 'monitor',
  alertChannelId: null,
  joinThreshold: 8,
  joinWindowSec: 60,
  minAccountAgeDays: 7,
  timeoutMinutes: 10,
  incidentCooldownSec: 300,
  maxActionsPerIncident: 10,
};

export function AntiRaidConfig({ guildId, initial, textChannels, lang }: {
  guildId: string;
  initial?: TAntiRaid;
  textChannels: SimpleChannel[];
  lang: Locale;
}) {
  const cs = lang === 'cs';
  const [cfg, setCfg] = useState<TAntiRaid>({ ...DEFAULT, ...initial });
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const text = cs
    ? {
        eyebrow: 'OCHRANA SERVERU / NÁJEZDY',
        title: 'Zachyť nájezd dřív, než zaplaví chat.',
        intro: 'Sleduj náhlé vlny nových členů. Při aktivní ochraně bot omezí pouze podezřelé účty mladší než nastavený limit.',
        enabled: 'Ochrana nájezdů',
        monitor: 'Nejdřív sledovat',
        monitorHint: 'Zaznamená incident a upozorní tým. Na členy nesáhne.',
        enforce: 'Omezit nové účty',
        enforceHint: 'Timeoutuje jen podezřelé účty pod věkovým limitem. Bez plošného lockdownu.',
        threshold: 'Příchodů před detekcí',
        window: 'Sledované období (s)',
        age: 'Účet mladší než (dní)',
        duration: 'Timeout (min)',
        cooldown: 'Pauza mezi incidenty (s)',
        cap: 'Max. účtů k omezení v incidentu',
        channel: 'Kanál pro bezpečnostní upozornění',
        choose: 'Vyber textový kanál',
        warning: 'Bezpečnostní pojistky',
        warningBody: 'Bot ignoruje připojené boty, majitele serveru a členy s administrátorskými/moderačními oprávněními. Omezí nejvýše nastavený počet členů v jednom incidentu. Režim sledování je výchozí a doporučený pro první test.',
        permissions: 'Pro automatický timeout potřebuje bot oprávnění Moderovat členy a vyšší roli než podezřelý člen. Selhání uvidíš v logu bota.',
        save: 'Uložit ochranu',
        saving: 'Ukládám…',
        on: 'Zapnuto',
        off: 'Vypnuto',
        status: 'Stav ochrany',
        monitorShort: 'Sleduje příchody, bez zásahu',
        enforceShort: 'Omezuje pouze nové účty',
        disabledShort: 'Detekce je vypnutá',
      }
    : {
        eyebrow: 'SERVER PROTECTION / JOIN RAIDS',
        title: 'Catch a raid before it floods the chat.',
        intro: 'Watch for sudden waves of new members. When enforcement is enabled, only suspicious accounts younger than your age limit are restricted.',
        enabled: 'Join-raid protection',
        monitor: 'Monitor first',
        monitorHint: 'Records incidents and alerts your team. No member actions.',
        enforce: 'Restrict new accounts',
        enforceHint: 'Times out only suspicious accounts below the age limit. No server-wide lockdown.',
        threshold: 'Joins before detection',
        window: 'Detection window (sec)',
        age: 'Accounts younger than (days)',
        duration: 'Timeout (min)',
        cooldown: 'Incident cooldown (sec)',
        cap: 'Max accounts restricted per incident',
        channel: 'Security alert channel',
        choose: 'Choose a text channel',
        warning: 'Safety rails',
        warningBody: 'The bot ignores joining bots, the server owner, and members with administrator/moderation permissions. It restricts no more than the configured number of members per incident. Monitoring is the default and recommended for initial testing.',
        permissions: 'Automatic timeouts require Moderate Members and a higher bot role than the suspicious member. Failures are reported in the bot log.',
        save: 'Save protection',
        saving: 'Saving…',
        on: 'On',
        off: 'Off',
        status: 'Protection status',
        monitorShort: 'Watching joins, no actions',
        enforceShort: 'Restricting new accounts only',
        disabledShort: 'Detection is off',
      };

  const save = () => startTransition(async () => setStatus(await saveAntiRaid(guildId, cfg)));
  const update = <K extends keyof TAntiRaid>(key: K, value: TAntiRaid[K]) =>
    setCfg(current => ({ ...current, [key]: value }));
  const selectedMode = cfg.mode === 'enforce' ? 'enforce' : 'monitor';

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-violet-300/15 bg-[#171520] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-500/[0.09] blur-3xl" aria-hidden />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold tracking-[0.2em] text-violet-300">{text.eyebrow}</p>
              <h2 className="mt-3 max-w-xl text-2xl font-bold leading-tight tracking-[-0.035em] text-white sm:text-3xl">{text.title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">{text.intro}</p>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/15 px-4 py-3">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${cfg.enabled ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/5 text-slate-400'}`}>
                <IconShield width={20} height={20} />
              </span>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{text.status}</span>
                <span className={`mt-0.5 block text-sm font-semibold ${cfg.enabled ? 'text-emerald-300' : 'text-slate-300'}`}>{cfg.enabled ? text.on : text.off}</span>
              </div>
              <Toggle label={text.enabled} on={cfg.enabled} onChange={value => update('enabled', value)} />
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {(['monitor', 'enforce'] as const).map((mode) => {
              const active = selectedMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update('mode', mode)}
                  className={`group flex min-h-28 items-start gap-3 rounded-xl border p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-violet-300 ${active ? 'border-violet-300/50 bg-violet-400/[0.09]' : 'border-white/10 bg-black/10 hover:border-white/20 hover:bg-white/[0.03]'}`}
                >
                  <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${active ? 'bg-violet-300/15 text-violet-200' : 'bg-white/5 text-slate-400'}`}>
                    {mode === 'monitor' ? <IconAlert width={17} height={17} /> : <IconShield width={17} height={17} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold text-white">{mode === 'monitor' ? text.monitor : text.enforce}<span aria-hidden className={`h-2 w-2 rounded-full ${active ? 'bg-violet-300' : 'bg-transparent'}`} /></span>
                    <span className="mt-1.5 block text-sm leading-5 text-slate-400">{mode === 'monitor' ? text.monitorHint : text.enforceHint}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className={`h-1.5 w-1.5 rounded-full ${cfg.enabled ? 'bg-emerald-300' : 'bg-slate-600'}`} aria-hidden />
            {cfg.enabled ? (selectedMode === 'monitor' ? text.monitorShort : text.enforceShort) : text.disabledShort}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-400/10 text-sky-300"><IconUsers width={17} height={17} /></span>
          <div>
            <h3 className="text-base font-semibold text-white">{cs ? 'Kdy spustit detekci' : 'When to detect a raid'}</h3>
            <p className="mt-1 text-sm leading-5 text-slate-400">{cs ? 'Detekce porovnává počet nových členů v klouzavém časovém okně.' : 'Detection compares new member joins in a rolling time window.'}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Field label={text.threshold}><NumInput value={cfg.joinThreshold} min={3} max={100} onChange={value => update('joinThreshold', value)} /></Field>
          <Field label={text.window}><NumInput value={cfg.joinWindowSec} min={10} max={600} onChange={value => update('joinWindowSec', value)} /></Field>
          <Field label={text.age}><NumInput value={cfg.minAccountAgeDays} min={0} max={365} onChange={value => update('minAccountAgeDays', value)} /></Field>
          <Field label={cs ? 'Upozorňovací kanál' : 'Alert channel'}>
            <select className="input-base w-full" value={cfg.alertChannelId ?? ''} onChange={event => update('alertChannelId', event.target.value || null)} aria-label={text.channel}>
              <option value="">{text.choose}</option>
              {textChannels.map(channel => <option key={channel.id} value={channel.id}>#{channel.name}</option>)}
            </select>
          </Field>
        </div>
      </section>

      <section className={`card transition-opacity ${selectedMode === 'enforce' ? 'opacity-100' : 'opacity-70'}`}>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-400/10 text-amber-200"><IconClock width={17} height={17} /></span>
          <div>
            <h3 className="text-base font-semibold text-white">{cs ? 'Meze automatického omezení' : 'Limits for automatic restrictions'}</h3>
            <p className="mt-1 text-sm leading-5 text-slate-400">{cs ? 'Tyto volby se použijí pouze v režimu „Omezit nové účty".' : 'These settings apply only in “Restrict new accounts” mode.'}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Field label={text.duration}><NumInput value={cfg.timeoutMinutes} min={1} max={1440} onChange={value => update('timeoutMinutes', value)} /></Field>
          <Field label={text.cap}><NumInput value={cfg.maxActionsPerIncident} min={1} max={25} onChange={value => update('maxActionsPerIncident', value)} /></Field>
          <Field label={text.cooldown}><NumInput value={cfg.incidentCooldownSec} min={30} max={3600} onChange={value => update('incidentCooldownSec', value)} /></Field>
        </div>
      </section>

      <aside className="rounded-xl border border-amber-300/15 bg-amber-300/[0.045] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-amber-200"><IconAlert width={18} height={18} /></span>
          <div>
            <h3 className="text-sm font-semibold text-amber-100">{text.warning}</h3>
            <p className="mt-1.5 text-sm leading-6 text-slate-300">{text.warningBody}</p>
            <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-5 text-slate-400">{text.permissions}</p>
          </div>
        </div>
      </aside>

      <SaveBar
        value={cfg}
        onDiscard={value => { setCfg(value); setStatus(null); }}
        onSave={save}
        pending={pending}
        saveLabel={text.save}
        savingLabel={text.saving}
        status={status}
      />
    </div>
  );
}
