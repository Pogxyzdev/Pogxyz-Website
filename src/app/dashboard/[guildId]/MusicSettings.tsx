'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/lib/i18n';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import type { MusicConfig } from '@/lib/redis';
import { toast } from '@/components/Toaster';
import { saveMusicConfig } from './actions';

const DEFAULTS: MusicConfig = {
  enabled: true,
  commandChannelId: null,
  djRoleId: null,
  maxQueueSize: 50,
  allowLinks: true,
};

export function MusicSettings({ guildId, initial, channels, roles, lang }: {
  guildId: string;
  initial?: MusicConfig;
  channels: SimpleChannel[];
  roles: SimpleRole[];
  lang: Locale;
}) {
  const cs = lang === 'cs';
  const [config, setConfig] = useState<MusicConfig>(initial ?? DEFAULTS);
  const [pending, startTransition] = useTransition();
  const field = 'input-base mt-1.5';

  function save() {
    startTransition(async () => {
      const result = await saveMusicConfig(guildId, config);
      result.ok ? toast.success(result.message) : toast.error(result.message);
    });
  }

  return (
    <div className="max-w-4xl space-y-6">
      <section className="card space-y-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--season-orange)' }}>{cs ? 'Hudební centrum' : 'Music control'}</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{cs ? 'Hudba ve voice kanálech' : 'Voice channel music'}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
            {cs
              ? 'Nastav, kde se hudba ovládá a kdo může měnit přehrávání. Bot se při připojení automaticky ztiší a zapne si self-deafen.'
              : 'Choose where music commands are used and who can control playback. The bot automatically self-deafens when it joins.'}
          </p>
        </header>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex min-h-16 items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-slate-200">
            <span>
              <span className="block font-medium text-white">{cs ? 'Hudba na serveru' : 'Music enabled'}</span>
              <span className="mt-0.5 block text-xs text-slate-400">{cs ? 'Povolí nebo zablokuje všechny hudební příkazy.' : 'Allow or block all music commands.'}</span>
            </span>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(event) => setConfig({ ...config, enabled: event.target.checked })}
              className="h-5 w-5 shrink-0 accent-orange-400"
              aria-label={cs ? 'Povolit hudbu' : 'Enable music'}
            />
          </label>
          <label className="flex min-h-16 items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-slate-200">
            <span>
              <span className="block font-medium text-white">{cs ? 'Povolit odkazy' : 'Allow links'}</span>
              <span className="mt-0.5 block text-xs text-slate-400">{cs ? 'Odkazy musí podporovat připojený Lavalink server.' : 'Links must be supported by the connected Lavalink server.'}</span>
            </span>
            <input
              type="checkbox"
              checked={config.allowLinks}
              onChange={(event) => setConfig({ ...config, allowLinks: event.target.checked })}
              className="h-5 w-5 shrink-0 accent-orange-400"
              aria-label={cs ? 'Povolit odkazy na hudbu' : 'Allow music links'}
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm text-slate-300">
            {cs ? 'Kanál pro příkazy' : 'Command channel'}
            <span className="mt-0.5 block text-xs text-slate-500">{cs ? 'Prázdné = příkazy lze použít všude.' : 'Leave empty to allow commands everywhere.'}</span>
            <select
              value={config.commandChannelId ?? ''}
              onChange={(event) => setConfig({ ...config, commandChannelId: event.target.value || null })}
              className={field}
            >
              <option value="">{cs ? 'Všechny textové kanály' : 'All text channels'}</option>
              {channels.filter((channel) => channel.type === 0 || channel.type === 5).map((channel) => (
                <option key={channel.id} value={channel.id}>#{channel.name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-300">
            {cs ? 'DJ role' : 'DJ role'}
            <span className="mt-0.5 block text-xs text-slate-500">{cs ? 'Volitelné; omezuje ovládací příkazy.' : 'Optional; restricts playback controls.'}</span>
            <select
              value={config.djRoleId ?? ''}
              onChange={(event) => setConfig({ ...config, djRoleId: event.target.value || null })}
              className={field}
            >
              <option value="">{cs ? 'Bez omezení podle role' : 'No role restriction'}</option>
              {roles.filter((role) => role.id !== guildId).map((role) => (
                <option key={role.id} value={role.id}>@{role.name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-300">
            {cs ? 'Limit fronty' : 'Queue limit'}
            <span className="mt-0.5 block text-xs text-slate-500">{cs ? 'Maximum čekajících skladeb, 1–100.' : 'Maximum queued tracks, 1–100.'}</span>
            <input
              type="number"
              min={1}
              max={100}
              value={config.maxQueueSize}
              onChange={(event) => setConfig({ ...config, maxQueueSize: Math.max(1, Math.min(100, Number(event.target.value) || 1)) })}
              className={field}
            />
          </label>
        </div>

        <div className="rounded-xl border px-4 py-3 text-sm leading-relaxed text-slate-300" style={{ borderColor: 'rgba(242, 122, 36, .25)', backgroundColor: 'rgba(242, 122, 36, .06)' }}>
          <strong style={{ color: 'var(--season-orange-bright)' }}>{cs ? 'Požadavek hostingu' : 'Hosting requirement'}</strong>
          <p className="mt-1">
            {cs
              ? 'Přehrávání potřebuje externí Lavalink server. Připojení nastavuje správce bota v proměnných prostředí hostingu; bez něj zůstanou příkazy vypnuté.'
              : 'Playback requires an external Lavalink server. The bot operator configures it through hosting environment variables; commands remain unavailable until then.'}
          </p>
        </div>

        <button type="button" disabled={pending} onClick={save} className="btn-primary min-h-11 disabled:cursor-not-allowed disabled:opacity-50">
          {pending ? (cs ? 'Ukládám…' : 'Saving…') : (cs ? 'Uložit nastavení hudby' : 'Save music settings')}
        </button>
      </section>
    </div>
  );
}
