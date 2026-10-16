'use server';
import { localizeActionResult } from '@/lib/action-locale';
import { assertWebOperational } from '@/lib/executive';
import { recordStaffEvent } from '@/lib/staff-journal';
import { revalidatePath } from 'next/cache';
import { verifyHeadAdmin } from '@/lib/staff';
import {
  addGateCredential, generateGateId, generateGatePassword, hashGatePassword, revokeGateCredential,
} from '@/lib/gate-store';

// Serverové akce sekce „Vrátný" — generování a odebírání přístupů
// pro ověřování na testovacím serveru (klíče v pogxyz:gate:*).
// Spravovat je smí jen head admin (HEAD_ADMIN_IDS) — přístupy rozhodují,
// kdo se dostane na testovací server.

export type GateActionResult = { ok: boolean; message: string; id?: string; password?: string };

/** Vytvoří nový přístup: vygeneruje ID a heslo, do databáze uloží jen otisk hesla. Heslo se vrátí jen jednou. */
export async function createGateCredential(raw: unknown): Promise<GateActionResult> { return localizeActionResult(await (async (): Promise<GateActionResult> => {
  const actor = await verifyHeadAdmin();
  if (!actor.ok) return { ok: false, message: 'Nemáš oprávnění k této akci. / You are not allowed to do this.' };
  const r = raw as { name?: unknown; roles?: unknown } | null;
  const name = typeof r?.name === 'string' ? r.name.trim() : '';
  const rawRoles = Array.isArray(r?.roles) ? r.roles : null;
  // Neplatné zadání rovnou odmítneme — nic se tiše nevynechává.
  if (rawRoles === null || rawRoles.some((x) => typeof x !== 'string' || !/^\d{17,20}$/.test(x)))
    return { ok: false, message: 'Neplatné ID rolí. / Invalid role IDs.' };
  const roles = [...new Set(rawRoles as string[])];
  if (name.length < 1 || name.length > 60)
    return { ok: false, message: 'Zadej jméno nebo poznámku (1–60 znaků). / Enter a name or note (1–60 characters).' };
  if (roles.length > 10)
    return { ok: false, message: 'Lze přiřadit nejvýše 10 rolí. / At most 10 roles can be assigned.' };
  try {
    await assertWebOperational();
    const password = generateGatePassword();
    const passHash = await hashGatePassword(password);
    // Kolize ID je prakticky nemožná, ale když nastane, zkusíme jiné ID.
    let id = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateGateId();
      const res = await addGateCredential({ id: candidate, name, passHash, roles, createdAt: Date.now(), createdBy: actor.discordId });
      if (res === 'ok') { id = candidate; break; }
      if (res === 'full')
        return { ok: false, message: 'Dosažen limit přístupů — nejprve některé odeber. / Credential limit reached — remove some first.' };
    }
    if (!id) return { ok: false, message: 'Nepodařilo se vygenerovat ID, zkus to znovu. / Could not generate an ID, try again.' };
    let journalSaved = true;
    await recordStaffEvent(actor.discordId, actor.name || actor.discordId, 'gate-credential', 'vytvořen přístup ' + id + (roles.length ? ' · role: ' + roles.join(', ') : '')).catch(() => { journalSaved = false; });
    revalidatePath('/staff');
    return {
      ok: true, id, password,
      message: 'Přístup vytvořen — heslo se zobrazí jen jednou, hned si ho zkopíruj. / Access created — the password is shown only once, copy it now.' + (journalSaved ? '' : ' Zásah odeslán, ale zápis do deníku selhal.'),
    };
  } catch {
    return { ok: false, message: 'Zápis do databáze selhal. / Database write failed.' };
  }
})()); }

/** Odebere přístup ze seznamu — dotyčný si s ním už nikdo neověří. */
export async function revokeGateCredentialAction(raw: unknown): Promise<GateActionResult> { return localizeActionResult(await (async (): Promise<GateActionResult> => {
  const actor = await verifyHeadAdmin();
  if (!actor.ok) return { ok: false, message: 'Nemáš oprávnění k této akci. / You are not allowed to do this.' };
  const id = typeof (raw as { id?: unknown })?.id === 'string' ? (raw as { id: string }).id : '';
  if (!/^PGX-[A-Z2-9]{6}$/.test(id))
    return { ok: false, message: 'Neplatné ID přístupu. / Invalid credential ID.' };
  try {
    await assertWebOperational();
    const removed = await revokeGateCredential(id);
    if (!removed) return { ok: false, message: 'Přístup nenalezen — možná ho mezitím někdo odebral. / Credential not found — it may have been removed meanwhile.' };
    let journalSaved = true;
    await recordStaffEvent(actor.discordId, actor.name || actor.discordId, 'gate-credential', 'odebrán přístup ' + id).catch(() => { journalSaved = false; });
    revalidatePath('/staff');
    return { ok: true, message: 'Přístup odebrán. / Credential removed.' + (journalSaved ? '' : ' Zásah odeslán, ale zápis do deníku selhal.') };
  } catch {
    return { ok: false, message: 'Zápis do databáze selhal. / Database write failed.' };
  }
})()); }
