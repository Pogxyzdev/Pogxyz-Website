'use server';
import { verifySeniorStaff } from '@/lib/staff';
import { assertWebOperational } from '@/lib/executive';
import { getLocale } from '@/lib/i18n-server';
import { getMaintenanceNotice, saveMaintenanceNotice } from '@/lib/maintenance-store';
import { NOTICE_TYPES, type NoticeType } from '@/lib/maintenance-notice';
import { revalidatePath } from 'next/cache';

export async function updateMaintenanceNotice(raw: unknown) {
  const cs = (await getLocale()) === 'cs';
  const actor = await verifySeniorStaff();
  if (!actor.ok) return { ok: false, message: cs ? 'Údržbu mohou spravovat pouze senior admini.' : 'Only senior admins can manage maintenance.' };
  const r = raw as Record<string, unknown> | null;
  if (!r || !['publish', 'end'].includes(String(r.operation)) || typeof r.revision !== 'string' || !/^[\w-]{1,80}$/.test(r.revision))
    return { ok: false, message: cs ? 'Neplatný požadavek.' : 'Invalid request.' };
  if (r.operation === 'publish' && (!NOTICE_TYPES.includes(r.type as NoticeType) || typeof r.detailCs !== 'string' || typeof r.detailEn !== 'string' || r.detailCs.length > 600 || r.detailEn.length > 600 || Boolean(r.detailCs.trim()) !== Boolean(r.detailEn.trim())))
    return { ok: false, message: cs ? 'Vyber typ údržby. Volitelné podrobnosti vyplň v obou jazycích (nejvýše 600 znaků).' : 'Choose a maintenance type. Add optional details in both languages (up to 600 characters).' };
  try {
    await assertWebOperational();
    const current = await getMaintenanceNotice();
    const notice = { ...current, active: r.operation === 'publish', revision: crypto.randomUUID(), updatedAt: Date.now(),
      ...(r.operation === 'publish' ? { type: r.type as NoticeType, detailCs: (r.detailCs as string).trim(), detailEn: (r.detailEn as string).trim() } : {}) };
    if (!await saveMaintenanceNotice(r.revision, notice, actor)) return { ok: false, message: cs ? 'Jiný admin mezitím upravil oznámení. Obnov stav a zkus to znovu.' : 'Another admin changed the announcement. Refresh and try again.' };
    revalidatePath('/staff'); revalidatePath('/'); revalidatePath('/dashboard', 'layout');
    return { ok: true, notice, message: cs ? (notice.active ? 'Oznámení o údržbě bylo zveřejněno.' : 'Oznámení o údržbě bylo ukončeno.') : (notice.active ? 'Maintenance announcement published.' : 'Maintenance announcement ended.') };
  } catch {
    return { ok: false, message: cs ? 'Změnu nelze potvrdit. Obnov stav před dalším pokusem.' : 'The change could not be confirmed. Refresh before trying again.' };
  }
}
