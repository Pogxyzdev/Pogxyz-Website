'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { NOTICE_COPY, NOTICE_TYPES, EMPTY_NOTICE, parseNotice, type MaintenanceNotice } from '@/lib/maintenance-notice';
import { MaintenanceCard } from '@/components/MaintenanceBanner';
import { updateMaintenanceNotice } from './maintenance-actions';
import { toast } from '@/components/Toaster';

export function MaintenancePanel({ initial, lang, canManage }: { initial: MaintenanceNotice | null; lang: 'cs' | 'en'; canManage: boolean }) {
  const cs = lang === 'cs', router = useRouter();
  const [saved, setSaved] = useState(initial), [draft, setDraft] = useState(initial ?? EMPTY_NOTICE), [pending, start] = useTransition();
  const [message, setMessage] = useState('');
  const dirty = saved && (saved.type !== draft.type || saved.detailCs !== draft.detailCs || saved.detailEn !== draft.detailEn);
  const send = (operation: 'publish' | 'end') => start(async () => {
    try {
      const result = await updateMaintenanceNotice({ ...draft, revision: saved?.revision, operation });
      setMessage(result.message);
      if (result.ok && result.notice) { setSaved(result.notice); setDraft(result.notice); toast.success(result.message); router.refresh(); }
      else toast.error(result.message);
    } catch { setMessage(cs ? 'Spojení selhalo. Obnov stav před dalším pokusem.' : 'Connection failed. Refresh before trying again.'); }
  });
  const refresh = () => start(async () => {
    try {
      const response = await fetch('/api/maintenance-notice', { cache: 'no-store' }); if (!response.ok) throw Error();
      const next = parseNotice(await response.json()); setSaved(next); setDraft(next); setMessage(cs ? 'Stav byl obnoven.' : 'Status refreshed.');
    } catch { setMessage(cs ? 'Stav se nepodařilo načíst. Zkus to znovu.' : 'Could not load status. Please try again.'); }
  });
  return <div className="space-y-6"><section className="card space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-semibold">{cs ? 'Oznámení o údržbě' : 'Maintenance announcements'}</h3><p className="mt-2 text-base text-slate-300">{cs ? 'Jedno přehledné oznámení na hlavní stránce i v dashboardu.' : 'One clear announcement on the homepage and in the dashboard.'}</p></div>
      <span className="maintenance-state">{saved === null ? (cs ? 'Stav neznámý' : 'Status unknown') : saved.active ? NOTICE_COPY[lang][saved.type].title : (cs ? 'Bez aktivního oznámení' : 'No active announcement')}</span></div>
    <p className="text-sm leading-6 text-slate-400">{cs ? 'Tato sekce zveřejňuje oznámení. Sama nevypíná bota ani hosting. Otevřené stránky si stav obnoví do 30 sekund.' : 'This section publishes announcements. It does not stop the bot or hosting. Open pages refresh the status within 30 seconds.'}</p>
    {!canManage && <p className="maintenance-access">{cs ? 'Zveřejnit, změnit nebo ukončit oznámení mohou pouze senior admini.' : 'Only senior admins may publish, edit or end announcements.'}</p>}
    <fieldset disabled={!canManage || pending || saved === null} className="space-y-5 disabled:opacity-60"><legend className="mb-3 font-semibold">{cs ? 'Typ údržby' : 'Maintenance type'}</legend>
      <div className="maintenance-options">{NOTICE_TYPES.map(type => <label key={type} data-selected={draft.type === type}><input type="radio" name="maintenance-type" value={type} checked={draft.type === type} onChange={() => setDraft({ ...draft, type })} /><span><strong>{NOTICE_COPY[lang][type].title}</strong><small>{NOTICE_COPY[lang][type].text}</small></span></label>)}</div>
      <div className="grid gap-4 md:grid-cols-2">{(['cs', 'en'] as const).map(locale => <label key={locale} className="block text-sm font-medium">{locale === 'cs' ? (cs ? 'Podrobnosti česky' : 'Details in Czech') : (cs ? 'Podrobnosti anglicky' : 'Details in English')}<textarea className="input-base mt-2" lang={locale} rows={4} maxLength={600} value={locale === 'cs' ? draft.detailCs : draft.detailEn} onChange={e => setDraft({ ...draft, [locale === 'cs' ? 'detailCs' : 'detailEn']: e.target.value })} placeholder={locale === 'cs' ? 'Např. plánovaná odstávka hostingu, dotčené funkce a očekávaný konec.' : 'For example, scheduled hosting downtime, affected features and estimated end.'} /></label>)}</div>
      <p className="text-sm text-slate-400">{cs ? 'Podrobnosti jsou volitelné. Pokud je doplníš, vyplň oba jazyky. Neuváděj hesla ani interní údaje.' : 'Details are optional. If you add them, fill in both languages. Do not include passwords or internal information.'}</p>
      <div className="flex flex-wrap gap-3"><button type="button" className="btn-primary" disabled={pending || Boolean(saved?.active && !dirty)} onClick={() => send('publish')}>{pending ? (cs ? 'Ukládám…' : 'Saving…') : saved?.active ? (cs ? 'Aktualizovat oznámení' : 'Update announcement') : (cs ? 'Zveřejnit údržbu' : 'Publish maintenance')}</button>
        {saved?.active && <button type="button" className="btn-ghost" onClick={() => send('end')}>{cs ? 'Ukončit oznámení' : 'End announcement'}</button>}
        {dirty && <button type="button" className="btn-ghost" onClick={() => setDraft(saved!)}>{cs ? 'Zrušit změny' : 'Discard changes'}</button>}</div>
    </fieldset>
    <button type="button" className="btn-ghost" disabled={pending} onClick={refresh}>{cs ? 'Načíst aktuální stav' : 'Load current status'}</button>
    <p role="status" className="text-sm">{message}</p>
  </section><MaintenanceCard notice={draft} preview /></div>;
}
