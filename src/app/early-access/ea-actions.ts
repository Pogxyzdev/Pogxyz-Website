'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

// Early Access Hub — příspěvky senior staffu. Všechny mutace guarduje
// verifySeniorStaff (fail-closed) + lehký rate-limit per uživatel.

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { verifySeniorStaff } from '@/lib/staff';
import { getEaPosts, saveEaPosts, type EaFeedItem } from '@/lib/redis';

export type EaResult = { ok: boolean; message: string };

// Best-effort rate-limit (per instanci serverless funkce): max 6 mutací/min.
const opLog = new Map<string, number[]>();
function rateLimited(id: string): boolean {
  const now = Date.now();
  const arr = (opLog.get(id) ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= 6) {
    opLog.set(id, arr);
    return true;
  }
  arr.push(now);
  opLog.set(id, arr);
  return false;
}

// Obrázky: jen https URL (CSP webu povoluje https: pro img-src). Discord CDN
// odkazy fungují, ale POZOR — Discordu po ~24 h expirují podpisy; pro trvalé
// obrázky je lepší stabilní hosting (např. Imgur).
const imageUrl = z
  .string()
  .trim()
  .max(600)
  .refine((v) => {
    try {
      return new URL(v).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Obrázek musí být https:// URL.');

const postSchema = z.object({
  title: z.string().trim().max(120),
  content: z.string().trim().min(1, 'Příspěvek nesmí být prázdný.').max(2000),
  images: z.array(imageUrl).max(4),
});

export async function createEaPostAction(raw: unknown): Promise<EaResult> { return localizeActionResult(await (async (): Promise<EaResult> => {
  await assertWebOperational();
  const check = await verifySeniorStaff();
  if (!check.ok) return { ok: false, message: 'Tohle smí jen vyšší staff.' };
  if (rateLimited(check.discordId)) return { ok: false, message: 'Zpomal — příliš mnoho akcí za minutu.' };
  const parsed = postSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatný příspěvek.' };

  const session = await auth();
  const item: EaFeedItem = {
    id: crypto.randomUUID(),
    kind: 'staff',
    title: parsed.data.title || undefined,
    content: parsed.data.content,
    authorId: check.discordId,
    authorName: check.name ?? 'PogXyz staff',
    authorAvatar: session?.user?.image ?? null,
    images: parsed.data.images,
    createdAt: Date.now(),
  };
  try {
    const posts = await getEaPosts();
    posts.unshift(item);
    await saveEaPosts(posts);
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath('/early-access');
  return { ok: true, message: 'Příspěvek zveřejněn v Early Access Hubu. 📣' };
})()); }

export async function deleteEaPostAction(id: unknown): Promise<EaResult> { return localizeActionResult(await (async (): Promise<EaResult> => {
  await assertWebOperational();
  const check = await verifySeniorStaff();
  if (!check.ok) return { ok: false, message: 'Tohle smí jen vyšší staff.' };
  if (rateLimited(check.discordId)) return { ok: false, message: 'Zpomal — příliš mnoho akcí za minutu.' };
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, message: 'Neplatné ID příspěvku.' };
  try {
    const posts = await getEaPosts();
    await saveEaPosts(posts.filter((p) => p.id !== parsed.data));
  } catch {
    return { ok: false, message: 'Smazání selhalo (databáze nedostupná).' };
  }
  revalidatePath('/early-access');
  return { ok: true, message: 'Příspěvek smazán.' };
})()); }
