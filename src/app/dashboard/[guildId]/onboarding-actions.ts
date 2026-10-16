'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { verifyGuildAccess } from '@/lib/access';
import { saveGuildConfig, type GuildConfig } from '@/lib/redis';

export type OnboardResult = { ok: boolean; message: string };

const snowflake = /^\d{17,20}$/;
const idOrEmpty = z.union([z.literal(''), z.string().regex(snowflake)]);

const schema = z.object({
  botLang: z.enum(['cs', 'en']),
  modLogChannelId: idOrEmpty,
  moderatorRoleId: idOrEmpty,
  welcomeChannelId: idOrEmpty,
});

async function guard(guildId: string): Promise<OnboardResult | null> {
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };
  return null;
}

/** Dokončení onboarding průvodce — uloží vybrané základy + označí hotovo. */
export async function completeOnboarding(guildId: string, raw: unknown): Promise<OnboardResult> { return localizeActionResult(await (async (): Promise<OnboardResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: 'Neplatná data průvodce.' };
  const d = parsed.data;
  const patch: Partial<GuildConfig> = { onboarded: true, botLang: d.botLang };
  if (d.modLogChannelId) patch.modLogChannelId = d.modLogChannelId;
  if (d.moderatorRoleId) patch.moderatorRoleId = d.moderatorRoleId;
  if (d.welcomeChannelId) patch.welcomeChannelId = d.welcomeChannelId;
  try {
    await saveGuildConfig(guildId, patch);
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Server je nastavený! 🎉' };
})()); }

/** Přeskočení průvodce — jen označí hotovo, nic nemění. */
export async function skipOnboarding(guildId: string): Promise<OnboardResult> { return localizeActionResult(await (async (): Promise<OnboardResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  try {
    await saveGuildConfig(guildId, { onboarded: true });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Průvodce přeskočen.' };
})()); }
