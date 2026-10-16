'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/lib/i18n';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import type { StaffShiftsConfig } from '@/lib/redis';
import { ResourceSelect, SelectionLocale } from '@/components/ResourceSelect';
import { toast } from '@/components/Toaster';
import { saveStaffShiftsConfig } from './actions';

const DEFAULTS: StaffShiftsConfig = {
  enabled: false,
  aTeamRoleId: null,
  shiftRoleId: null,
  logChannelId: null,
  boardChannelId: null,
  announcementEnabled: false,
  announcementChannelId: null,
};

export function StaffShiftsSettings({ guildId, initial, channels, roles, lang }: {
  guildId: string;
  initial?: StaffShiftsConfig;
  channels: SimpleChannel[];
  roles: SimpleRole[];
  lang: Locale;
}) {
  const cs = lang === 'cs';
  const [config, setConfig] = useState<StaffShiftsConfig>({ ...DEFAULTS, ...initial });
  const [pending, startTransition] = useTransition();
  const field = 'input-base mt-1.5';
  const channelOptions = channels
    .filter((channel) => channel.type === 0 || channel.type === 5)
    .map((channel) => ({ id: channel.id, name: `#${channel.name}`, group: channel.group }));
  const roleOptions = roles
    .filter((role) => role.id !== guildId && !role.managed)
    .map((role) => ({ id: role.id, name: `@${role.name}`, group: role.group, color: role.color }));

  function save() {
    startTransition(async () => {
      const result = await saveStaffShiftsConfig(guildId, config);
      result.ok ? toast.success(result.message) : toast.error(result.message);
    });
  }

  return (
    <SelectionLocale.Provider value={lang}>
      <div className="max-w-4xl space-y-6">
        <section className="card space-y-5">
          <header>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
              {cs ? 'Dostupnost týmu' : 'Team presence'}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              {cs ? 'Staff v chatu' : 'Staff in chat'}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
              {cs
                ? 'Člen A-teamu zahájí směnu příkazem /shift start a ukončí ji přes /shift end. Bez zprávy po dobu 10 minut směna skončí automaticky.'
                : 'A-team members start with /shift start and finish with /shift end. A shift ends automatically after 10 minutes without a message.'}
            </p>
          </header>

          <label className="flex min-h-16 items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-slate-200">
            <span>
              <span className="block font-medium text-white">{cs ? 'Evidence staff směn' : 'Staff shift tracking'}</span>
              <span className="mt-0.5 block text-xs text-slate-400">
                {cs ? 'Povolí příkazy, služební roli, logy a denní přehled.' : 'Enable shift commands, the on-duty role, logs and the daily board.'}
              </span>
            </span>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(event) => setConfig({ ...config, enabled: event.target.checked })}
              className="h-5 w-5 shrink-0 accent-emerald-400"
              aria-label={cs ? 'Povolit staff směny' : 'Enable staff shifts'}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-slate-300">
              <ResourceSelect
                label={cs ? 'A-team role' : 'A-team role'}
                options={roleOptions}
                value={config.aTeamRoleId ?? ''}
                placeholder={cs ? 'Vyber roli, která může začít směnu' : 'Choose who can start a shift'}
                prefix="@"
                onChange={(value) => setConfig({ ...config, aTeamRoleId: value || null })}
              />
              <p className="mt-1 text-xs text-slate-500">
                {cs ? 'Pouze členové s touto rolí mohou směnu zahájit.' : 'Only members with this role can start a shift.'}
              </p>
            </label>
            <label className="block text-sm text-slate-300">
              <ResourceSelect
                label={cs ? 'Služební role' : 'On-duty role'}
                options={roleOptions}
                value={config.shiftRoleId ?? ''}
                placeholder={cs ? 'Role přidávaná po dobu směny' : 'Role granted during a shift'}
                prefix="@"
                onChange={(value) => setConfig({ ...config, shiftRoleId: value || null })}
              />
              <p className="mt-1 text-xs text-slate-500">
                {cs ? 'Bot musí mít tuto roli pod svou nejvyšší rolí.' : 'The bot’s highest role must be above this role.'}
              </p>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-300">
              {cs ? 'Kanál logů směn' : 'Shift log channel'}
              <span className="mt-0.5 block text-xs text-slate-500">
                {cs
                  ? 'Zaznamená začátek, konec, počet zpráv, aktivní kanály a odkazy na posledních 10 zpráv. Jejich text se neukládá.'
                  : 'Records starts, ends, message counts, active channels and links to the last 10 messages. Message contents are not stored.'}
              </span>
              <select
                value={config.logChannelId ?? ''}
                onChange={(event) => setConfig({ ...config, logChannelId: event.target.value || null })}
                className={field}
              >
                <option value="">{cs ? 'Vyber kanál' : 'Choose a channel'}</option>
                {channelOptions.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-300">
              {cs ? 'Denní přehled směn' : 'Daily shift board'}
              <span className="mt-0.5 block text-xs text-slate-500">
                {cs ? 'Bot udržuje jeden embed s aktivními a ukončenými směnami.' : 'The bot maintains one embed with active and ended shifts.'}
              </span>
              <select
                value={config.boardChannelId ?? ''}
                onChange={(event) => setConfig({ ...config, boardChannelId: event.target.value || null })}
                className={field}
              >
                <option value="">{cs ? 'Vyber kanál' : 'Choose a channel'}</option>
                {channelOptions.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
            <label className="flex items-center justify-between gap-4 text-sm text-slate-200">
              <span>
                <span className="block font-medium text-white">{cs ? 'Oznámit, že je moderátor online' : 'Announce when a moderator is online'}</span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  {cs ? 'Při zahájení směny pošle bot do vybraného chatu jméno člena a informaci, že je dostupný.' : 'When a shift starts, post the moderator’s name and availability in a chosen chat.'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.announcementEnabled}
                onChange={(event) => setConfig({ ...config, announcementEnabled: event.target.checked })}
                className="h-5 w-5 shrink-0 accent-emerald-400"
                aria-label={cs ? 'Zapnout oznámení moderátora' : 'Enable moderator announcements'}
              />
            </label>
            {config.announcementEnabled && (
              <label className="mt-4 block text-sm text-slate-300">
                {cs ? 'Kanál pro oznámení' : 'Announcement channel'}
                <select
                  value={config.announcementChannelId ?? ''}
                  onChange={(event) => setConfig({ ...config, announcementChannelId: event.target.value || null })}
                  className={field}
                >
                  <option value="">{cs ? 'Vyber general chat' : 'Choose a general chat'}</option>
                  {channelOptions.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm leading-relaxed text-slate-300">
            <strong className="text-emerald-200">{cs ? 'Denní přehled' : 'Daily overview'}</strong>
            <p className="mt-1">
              {cs
                ? 'Přehled se každý den v 00:00 UTC začne plnit znovu. Dokončené záznamy zůstávají uložené 31 dní; aktivní směny se zachovají i po restartu bota.'
                : 'The board starts a fresh day at 00:00 UTC. Completed records are retained for 31 days; active shifts survive bot restarts.'}
            </p>
          </div>

          <button type="button" disabled={pending} onClick={save} className="btn-primary min-h-11 disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? (cs ? 'Ukládám…' : 'Saving…') : (cs ? 'Uložit nastavení směn' : 'Save shift settings')}
          </button>
        </section>
      </div>
    </SelectionLocale.Provider>
  );
}
