'use server';
import { localizeActionResult } from '@/lib/action-locale';
import { assertWebOperational } from '@/lib/executive';
import { validateGuildResources } from '@/lib/guild-resources';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { verifyGuildAccess } from '@/lib/access';
import { getGuildConfig, saveGuildConfig, purgeShieldData, type AiShieldConfig } from '@/lib/redis';

export type FeatureResult = { ok: boolean; message: string };

const snowflake = z.string().regex(/^\d{17,20}$/);
const optional = z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null);
const punish = z.object({ enabled: z.boolean(), action: z.enum(['log', 'delete', 'timeout']) }).strict();

const shieldSchema = z.object({
  enabled: z.boolean(),
  consentGiven: z.boolean(),
  sensitivity: z.enum(['relaxed', 'balanced', 'strict']),
  categories: z.object({
    threat: punish, harassment: punish, hate: punish, sexual: punish, doxxing: punish, scam: punish,
    self_harm: z.object({ enabled: z.boolean(), action: z.enum(['care', 'log']) }).strict(),
  }).strict(),
  timeoutMinutes: z.number().int().min(1).max(1440),
  alertChannelId: optional,
  alertRoleId: optional,
  notifyUser: z.boolean(),
  allowAppeals: z.boolean(),
  careMode: z.boolean(),
  deescalation: z.boolean(),
  exemptRoleIds: z.array(snowflake).max(50),
  exemptChannelIds: z.array(snowflake).max(50),
  retentionDays: z.union([z.literal(7), z.literal(14), z.literal(30)]),
  dailyLimit: z.number().int().min(20).max(2000),
}).strict();

async function guard(guildId: string): Promise<FeatureResult | null> {
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };
  return null;
}

export async function saveShieldAction(guildId: string, raw: unknown): Promise<FeatureResult & { consent?: AiShieldConfig['consent'] }> { return localizeActionResult(await (async () => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = shieldSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: 'Neplatné nastavení Pogxyz Shield.' };
  const { consentGiven, ...cfg } = parsed.data;
  if (cfg.enabled && !consentGiven) return { ok: false, message: 'Pro zapnutí potvrď, že rozumíš zpracování podezřelých zpráv pomocí AI.' };
  if (cfg.enabled && !cfg.alertChannelId) return { ok: false, message: 'Vyber kanál pro upozornění týmu — bez něj by zásahy nikdo neviděl.' };
  const resourceError = await validateGuildResources(
    guildId,
    [{ id: cfg.alertChannelId, types: [0, 5] }, ...cfg.exemptChannelIds.map((id) => ({ id }))],
    [cfg.alertRoleId, ...cfg.exemptRoleIds],
  );
  if (resourceError) return { ok: false, message: resourceError };

  // Souhlas si pamatujeme (kdo a kdy); odebráním souhlasu se funkce vypne.
  const session = await auth();
  const existing = (await getGuildConfig(guildId))?.aiShield?.consent ?? null;
  const consent = consentGiven ? (existing ?? { at: Date.now(), by: session?.discordId ?? 'unknown' }) : null;
  const next: AiShieldConfig = { ...cfg, enabled: cfg.enabled && !!consent, consent };
  try {
    await saveGuildConfig(guildId, { aiShield: next });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, consent, message: next.enabled ? 'Pogxyz Shield uložen a aktivní. Bot ho začne používat během pár sekund. 🛡️' : 'Nastavení Pogxyz Shield uloženo (ochrana je vypnutá).' };
})()); }

export async function purgeShieldAction(guildId: string): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  try {
    await purgeShieldData(guildId);
  } catch {
    return { ok: false, message: 'Mazání selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Všechny uložené případy a statistiky Pogxyz Shield byly smazány.' };
})()); }
