'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { recordStaffEvent } from '@/lib/staff-journal';
import { revalidatePath } from 'next/cache';
import { verifyStaff } from '@/lib/staff';
import { setControl, setEventsControl, addToBlacklist, removeFromBlacklist, setSeasonalAvailability, setEaChannel, type SeasonalAvailability } from '@/lib/redis';

export type ActState = { ok: boolean; message: string } | null;

const SNOWFLAKE = /^\d{17,20}$/;

async function guard(): Promise<string | null> {
  const check = await verifyStaff();
  if (!check.ok) return 'Nemáš oprávnění k této akci. / You are not allowed to do this.';
  return null;
}

export async function botControl(_prev: ActState, formData: FormData): Promise<ActState> { return localizeActionResult(await (async (): Promise<ActState> => {
  await assertWebOperational();
  const denied = await guard();
  if (denied) return { ok: false, message: denied };
  const cmd = String(formData.get('cmd') ?? '');
  const bot = String(formData.get('bot') ?? 'main');
  if(bot !== 'main')return {ok:false,message:'Neplatný bot.'};
  const apply = setControl;
  try {
    if (cmd === 'restart') await apply({ cmd: 'restart' });
    else if (cmd === 'off') await apply({ mode: 'off', cmd: null });
    else if (cmd === 'on') await apply({ mode: 'on', cmd: null });
    else return { ok: false, message: 'Neznámý příkaz.' };
  } catch {
    return { ok: false, message: 'Zápis do databáze selhal.' };
  }
  const actor=await verifyStaff();
  let journalSaved=true;
  if(actor.ok)await recordStaffEvent(actor.discordId,actor.name||actor.discordId,'bot-control',bot+': '+cmd).catch(()=>{journalSaved=false;});
  revalidatePath('/staff');
  const who = 'Pogxyz';
  const msgs: Record<string, string> = {
    restart: 'Restart Pogxyz odeslán (~15 s).',
    off: `🔧 Údržba pro ${who} zapnuta — přestane reagovat do ~15 s.`,
    on: `✅ ${who} probuzen z údržby (do ~15 s).`,
  };
  return { ok: true, message: msgs[cmd]+(journalSaved?'':' Zásah odeslán, ale zápis do deníku selhal.') };
})()); }

/** Globální dostupnost šablon sezónních eventů (event creator hlavního bota). */
export async function setSeasonalAvailabilityAction(raw: unknown): Promise<NonNullable<ActState>> { return localizeActionResult(await (async (): Promise<NonNullable<ActState>> => {
  await assertWebOperational();
  const denied = await guard();
  if (denied) return { ok: false, message: denied };
  const r = raw as Partial<SeasonalAvailability> | null;
  if (!r || typeof r !== 'object') return { ok: false, message: 'Neplatná data.' };
  const next: SeasonalAvailability = {
    xmas: Boolean(r.xmas),
    easter: Boolean(r.easter),
    halloween: Boolean(r.halloween),
  };
  try {
    await setSeasonalAvailability(next);
  } catch {
    return { ok: false, message: 'Zápis do databáze selhal.' };
  }
  revalidatePath('/staff');
  const onCount = Object.values(next).filter(Boolean).length;
  return { ok: true, message: `🎪 Dostupnost šablon uložena (${onCount}/3 zapnuto). Servery to uvidí okamžitě, bot do minuty.` };
})()); }

/** Kanál na support serveru, jehož zprávy bot zrcadlí do Early Access Hubu. */
export async function setEaChannelAction(raw: unknown): Promise<NonNullable<ActState>> { return localizeActionResult(await (async (): Promise<NonNullable<ActState>> => {
  await assertWebOperational();
  const denied = await guard();
  if (denied) return { ok: false, message: denied };
  const id = String(raw ?? '').trim();
  if (id && !SNOWFLAKE.test(id)) return { ok: false, message: 'Neplatné ID kanálu (17–20 číslic).' };
  try {
    await setEaChannel(id || null);
  } catch {
    return { ok: false, message: 'Zápis do databáze selhal.' };
  }
  revalidatePath('/staff');
  return { ok: true, message: id ? `📣 EA oznamovací kanál nastaven (${id}). Bot ho načte do minuty.` : '📣 EA oznamovací kanál vypnut.' };
})()); }

export async function blacklistAction(_prev: ActState, formData: FormData): Promise<ActState> { return localizeActionResult(await (async (): Promise<ActState> => {
  await assertWebOperational();
  const denied = await guard();
  if (denied) return { ok: false, message: denied };
  const op = String(formData.get('op') ?? '');
  const id = String(formData.get('id') ?? '').trim();
  if (!SNOWFLAKE.test(id)) return { ok: false, message: 'Neplatné ID serveru (17–20 číslic).' };
  try {
    if (op === 'add') await addToBlacklist(id);
    else if (op === 'remove') await removeFromBlacklist(id);
    else return { ok: false, message: 'Neznámá operace.' };
  } catch {
    return { ok: false, message: 'Zápis do databáze selhal.' };
  }
  revalidatePath('/staff');
  return { ok: true, message: op === 'add' ? `⛔ Server ${id} přidán na blacklist — bot ho opustí do ~15 s.` : `✅ Server ${id} odebrán z blacklistu.` };
})()); }
