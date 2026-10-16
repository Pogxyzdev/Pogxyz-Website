'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { assertWebOperational } from '@/lib/executive';
import { verifyGuildAccess } from '@/lib/access';
import { saveGuildConfig, type BoostConfig, type QodConfig } from '@/lib/redis';

const channelId = z.string().regex(/^\d{17,20}$/).nullable();
const timeZone = z.string().min(1).max(80).refine((value) => {
  try { new Intl.DateTimeFormat('en-US', { timeZone: value }); return true; } catch { return false; }
}, 'Neplatné časové pásmo.');

const configSchema = z.object({
  qod: z.object({
    enabled: z.boolean(),
    channelId,
    time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    timeZone,
  }),
  boost: z.object({
    enabled: z.boolean(),
    channelId,
    title: z.string().trim().min(1).max(256),
    description: z.string().trim().max(4000),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    imageUrl: z.union([z.literal(''), z.string().url().refine((value) => value.startsWith('https://'))]).optional(),
  }),
}).refine((value) => !value.qod.enabled || value.qod.channelId, { path: ['qod', 'channelId'], message: 'Vyber kanál pro QOD.' })
  .refine((value) => !value.boost.enabled || value.boost.channelId, { path: ['boost', 'channelId'], message: 'Vyber kanál pro boost oznámení.' });

export async function saveQodBoostConfig(guildId: string, input: unknown): Promise<{ ok: boolean; message: string }> {
  await assertWebOperational();
  if (!/^\d{17,20}$/.test(guildId)) return { ok: false, message: 'Neplatný server.' };
  const access = await verifyGuildAccess(guildId);
  if (!access.ok || !access.botPresent) return { ok: false, message: 'Nemáš oprávnění spravovat tento server nebo na něm bot není.' };

  const parsed = configSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace.' };

  const qod: QodConfig = parsed.data.qod;
  const boost: BoostConfig = { ...parsed.data.boost, imageUrl: parsed.data.boost.imageUrl || null };
  try {
    await saveGuildConfig(guildId, { qod, boostAnnouncement: boost });
  } catch {
    return { ok: false, message: 'Uložení selhalo. Zkus to znovu.' };
  }

  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Nastavení QOD a boostů bylo uloženo.' };
}