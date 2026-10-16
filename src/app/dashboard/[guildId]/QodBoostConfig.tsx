'use client';

import { useState, useTransition } from 'react';
import type { BoostConfig, QodConfig } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import type { SimpleChannel } from '@/lib/discord';
import { toast } from '@/components/Toaster';
import { saveQodBoostConfig } from './qod-boost-actions';

const TIME_ZONES = ['Europe/Prague', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'UTC'];

export function QodBoostConfig({ guildId, initialQod, initialBoost, channels, lang }: {
  guildId: string;
  initialQod?: QodConfig;
  initialBoost?: BoostConfig;
  channels: SimpleChannel[];
  lang: Locale;
}) {
  const cs = lang === 'cs';
  const [qod, setQod] = useState<QodConfig>(initialQod ?? { enabled: false, channelId: null, time: '09:00', timeZone: 'Europe/Prague' });
  const [boost, setBoost] = useState<BoostConfig>(initialBoost ?? { enabled: false, channelId: null, title: 'Nový server boost!', description: 'Děkujeme {user} za podporu serveru **{server}**! 💜', color: '#f47fff', imageUrl: '' });
  const [pending, startTransition] = useTransition();
  const channelOptions = channels.map((channel) => <option key={channel.id} value={channel.id}>#{channel.name}</option>);
  const field = 'input-base mt-1.5';

  function save() {
    startTransition(async () => {
      const result = await saveQodBoostConfig(guildId, { qod, boost });
      result.ok ? toast.success(result.message) : toast.error(result.message);
    });
  }

  return (
    <div className="max-w-4xl space-y-6">
      <section className="card space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">{cs ? 'Otázka dne' : 'Question of the day'}</h2>
          <p className="mt-1 text-sm text-slate-400">{cs ? 'Každý den odešle novou náhodně sestavenou otázku. Opakování se zabrání až do vyčerpání knihovny.' : 'Posts a new randomly composed question every day. Questions are not repeated until the pool is exhausted.'}</p>
        </div>
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input type="checkbox" checked={qod.enabled} onChange={(event) => setQod({ ...qod, enabled: event.target.checked })} className="h-4 w-4 accent-rose-400" />
          {cs ? 'Zapnout QOD' : 'Enable QOD'}
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm text-slate-300">{cs ? 'Kanál' : 'Channel'}
            <select value={qod.channelId ?? ''} onChange={(event) => setQod({ ...qod, channelId: event.target.value || null })} className={field}>
              <option value="">{cs ? 'Vyber kanál' : 'Choose a channel'}</option>{channelOptions}
            </select>
          </label>
          <label className="text-sm text-slate-300">{cs ? 'Čas odeslání' : 'Send time'}
            <input type="time" value={qod.time} onChange={(event) => setQod({ ...qod, time: event.target.value })} className={field} />
          </label>
          <label className="text-sm text-slate-300">{cs ? 'Časové pásmo' : 'Time zone'}
            <input list="qod-time-zones" value={qod.timeZone} onChange={(event) => setQod({ ...qod, timeZone: event.target.value })} placeholder="Europe/Prague" className={field} />
            <datalist id="qod-time-zones">{TIME_ZONES.map((zone) => <option key={zone} value={zone} />)}</datalist>
          </label>
        </div>
      </section>

      <section className="card space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">{cs ? 'Oznámení o boostu' : 'Server boost announcement'}</h2>
          <p className="mt-1 text-sm text-slate-400">{cs ? 'Uprav embed, který bot pošle při novém boostu serveru.' : 'Customize the embed sent when someone boosts the server.'}</p>
        </div>
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input type="checkbox" checked={boost.enabled} onChange={(event) => setBoost({ ...boost, enabled: event.target.checked })} className="h-4 w-4 accent-fuchsia-400" />
          {cs ? 'Zapnout boost oznámení' : 'Enable boost announcements'}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-slate-300">{cs ? 'Kanál' : 'Channel'}
            <select value={boost.channelId ?? ''} onChange={(event) => setBoost({ ...boost, channelId: event.target.value || null })} className={field}>
              <option value="">{cs ? 'Vyber kanál' : 'Choose a channel'}</option>{channelOptions}
            </select>
          </label>
          <label className="text-sm text-slate-300">{cs ? 'Titulek embedu' : 'Embed title'}
            <input value={boost.title} maxLength={256} onChange={(event) => setBoost({ ...boost, title: event.target.value })} className={field} />
          </label>
          <label className="text-sm text-slate-300">{cs ? 'Barva' : 'Color'}
            <span className="mt-1.5 flex h-11 items-center gap-3 rounded-xl border border-white/10 bg-ink-800 px-3">
              <input type="color" value={boost.color} onChange={(event) => setBoost({ ...boost, color: event.target.value })} className="h-7 w-9 cursor-pointer border-0 bg-transparent p-0" />
              <span className="font-mono text-xs text-slate-400">{boost.color}</span>
            </span>
          </label>
          <label className="text-sm text-slate-300">{cs ? 'Obrázek embedu (volitelné)' : 'Embed image (optional)'}
            <input type="url" value={boost.imageUrl ?? ''} placeholder="https://…" onChange={(event) => setBoost({ ...boost, imageUrl: event.target.value })} className={field} />
          </label>
        </div>
        <label className="block text-sm text-slate-300">{cs ? 'Text oznámení' : 'Announcement text'}
          <textarea value={boost.description} maxLength={4000} rows={4} onChange={(event) => setBoost({ ...boost, description: event.target.value })} className={`${field} resize-y`} />
        </label>
        <p className="text-xs text-slate-500">{cs ? 'Proměnné: {user}, {server}, {boostCount}. Zmínka je povolena pouze u boostujícího člena.' : 'Variables: {user}, {server}, {boostCount}. Only the boosting member can be mentioned.'}</p>
        <div className="rounded-lg border-l-4 bg-[#313338] px-4 py-3 text-sm text-slate-200" style={{ borderColor: boost.color }}>
          <strong>{boost.title || (cs ? 'Náhled titulku' : 'Title preview')}</strong>
          <p className="mt-1 whitespace-pre-wrap text-slate-300">{boost.description.replaceAll('{user}', cs ? '@Člen' : '@Member').replaceAll('{server}', 'Server').replaceAll('{boostCount}', '12') || (cs ? 'Náhled textu oznámení' : 'Announcement preview')}</p>
        </div>
        <button type="button" disabled={pending} onClick={save} className="btn-primary disabled:opacity-50">{pending ? (cs ? 'Ukládám…' : 'Saving…') : (cs ? 'Uložit nastavení' : 'Save settings')}</button>
      </section>
    </div>
  );
}