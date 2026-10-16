'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

// Embed builder — odeslání embedu do kanálu přes frontu, kterou zpracovává
// bot (žádné přímé posílání z webu; bot si ověří práva v kanálu sám).

import { validateGuildResources } from '@/lib/guild-resources';
import { z } from 'zod';
import { verifyGuildAccess } from '@/lib/access';
import { enqueueEmbedSend, type EmbedPayload } from '@/lib/redis';

export type FeatureResult = { ok: boolean; message: string };

const snowflake = z.string().regex(/^\d{17,20}$/);
const httpsUrl = z
  .string()
  .trim()
  .max(600)
  .refine((v) => {
    try {
      return new URL(v).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Odkaz musí být https:// URL.');
const optUrl = z.union([z.literal(''), httpsUrl]).transform((v) => v || undefined);

const embedSchema = z.object({
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  title: z.string().trim().max(256),
  description: z.string().trim().max(4000),
  authorName: z.string().trim().max(256),
  authorIconUrl: optUrl,
  thumbnailUrl: optUrl,
  imageUrl: optUrl,
  footerText: z.string().trim().max(2048),
  footerIconUrl: optUrl,
  fields: z
    .array(z.object({ name: z.string().trim().min(1).max(256), value: z.string().trim().min(1).max(1024), inline: z.boolean() }))
    .max(5),
});

export async function sendEmbedAction(guildId: string, channelId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) {
    return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  }
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };
  if (!snowflake.safeParse(channelId).success) return { ok: false, message: 'Vyber kanál, kam se má embed poslat.' };
  const parsed = embedSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatný embed.' };
  const e = parsed.data;
  if (e.title.length + e.description.length + e.authorName.length + e.footerText.length + e.fields.reduce((n,f)=>n+f.name.length+f.value.length,0) > 6000) return {ok:false,message:'Embed může mít dohromady nejvýše 6000 znaků.'};
  const resourceError = await validateGuildResources(guildId, [{id:channelId,types:[0,5]}]);
  if (resourceError) return {ok:false,message:resourceError};
  if (!e.title && !e.description && !e.imageUrl && e.fields.length === 0) {
    return { ok: false, message: 'Embed potřebuje aspoň nadpis, text, obrázek nebo pole.' };
  }
  const embed: EmbedPayload = {
    color: e.color?.toLowerCase(),
    title: e.title || undefined,
    description: e.description || undefined,
    authorName: e.authorName || undefined,
    authorIconUrl: e.authorIconUrl,
    thumbnailUrl: e.thumbnailUrl,
    imageUrl: e.imageUrl,
    footerText: e.footerText || undefined,
    footerIconUrl: e.footerIconUrl,
    fields: e.fields.length ? e.fields : undefined,
  };
  try {
    await enqueueEmbedSend({ guildId, channelId, embed, ts: Date.now() });
  } catch {
    return { ok: false, message: 'Zařazení do fronty selhalo (databáze nedostupná).' };
  }
  return { ok: true, message: 'Embed zařazen — bot ho odešle do ~15 sekund. 📨' };
})()); }
