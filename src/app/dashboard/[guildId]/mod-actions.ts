'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { validateGuildResources } from '@/lib/guild-resources';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { verifyGuildAccess } from '@/lib/access';
import { saveGuildConfig, type AntiRaidConfig, type AutomodConfig, type LevelingConfig, type StarboardConfig, type TempVoiceConfig, type CommandsConfig, type UtilityConfig } from '@/lib/redis';

export type FeatureResult = { ok: boolean; message: string };

const snowflake = z.string().regex(/^\d{17,20}$/);
const idList = z.array(snowflake).max(60);

const automodSchema = z.object({
  mode: z.enum(['enforce', 'monitor']).optional().default('enforce'),
  duplicateScope: z.enum(['server', 'channel']).optional().default('server'),
  scanEdits: z.boolean().optional().default(true),
  allowedDomains: z.array(z.string().trim().toLowerCase().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/)).max(30).optional().default([]),
  duplicateWindowSec: z.number().int().min(5).max(120).optional().default(15),
  duplicateLimit: z.number().int().min(2).max(10).optional().default(3),
  punishmentThreshold: z.number().int().min(1).max(20).optional().default(1),
  violationWindowSec: z.number().int().min(10).max(300).optional().default(60),
  actionCooldownSec: z.number().int().min(5).max(300).optional().default(15),
  enabled: z.boolean(),
  action: z.enum(['delete', 'warn', 'mute']),
  muteMinutes: z.number().int().min(1).max(40320),
  ignoredRoles: idList,
  ignoredChannels: idList,
  rules: z.object({
    attachments: z.number().int().min(0).max(10).optional().default(0),
    maxLength: z.number().int().min(0).max(4000).refine(value=>value===0||value>=100).optional().default(0),
    invites: z.boolean(),
    links: z.boolean(),
    everyone: z.boolean(),
    duplicate: z.boolean(),
    zalgo: z.boolean(),
    massMention: z.number().int().min(0).max(50),
    emoji: z.number().int().min(0).max(100),
    newlines: z.number().int().min(0).max(100),
    spam: z.object({ messages: z.number().int().min(0).max(50), seconds: z.number().int().min(1).max(60) }),
    caps: z.number().int().min(0).max(100),
    badWords: z.array(z.string().trim().max(60)).max(200),
  }),
});

const antiRaidSchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(['monitor', 'enforce']).default('monitor'),
  alertChannelId: z.union([z.literal(''), z.null(), snowflake]).transform(value => value || null),
  joinThreshold: z.number().int().min(3).max(100),
  joinWindowSec: z.number().int().min(10).max(600),
  minAccountAgeDays: z.number().int().min(0).max(365),
  timeoutMinutes: z.number().int().min(1).max(1440),
  incidentCooldownSec: z.number().int().min(30).max(3600),
  maxActionsPerIncident: z.number().int().min(1).max(25),
});

const levelingSchema = z.object({
  enabled: z.boolean(),
  xpPerMessage: z.number().int().min(1).max(500),
  cooldownSec: z.number().int().min(0).max(3600),
  announce: z.boolean(),
  levelUpMessage: z.string().max(1000),
  levelUpChannelId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  roleRewards: z.array(z.object({ level: z.number().int().min(1).max(1000), roleId: snowflake })).max(30),
  xpBoostRoles: z.array(z.object({
    roleId: snowflake,
    multiplier: z.number().min(1).max(10),
  })).max(30).optional().default([]),
  ignoredChannels: idList,
  noXpRoles: idList,
}).superRefine((config, ctx) => {
  const roleIds = config.xpBoostRoles.map(({ roleId }) => roleId);
  if (new Set(roleIds).size !== roleIds.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['xpBoostRoles'], message: 'Každá booster role může být nastavena jen jednou.' });
  }
});

async function guard(guildId: string): Promise<FeatureResult | null> {
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };
  return null;
}

export async function saveAutomod(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = automodSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace automodu.' };
  const resourceError = await validateGuildResources(guildId, parsed.data.ignoredChannels.map(id=>({id})), parsed.data.ignoredRoles);
  if(resourceError)return {ok:false,message:resourceError};
  try {
    await saveGuildConfig(guildId, { automod: parsed.data as AutomodConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Automod uložen. Bot ho začne používat během pár sekund.' };
})()); }

export async function saveAntiRaid(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = antiRaidSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace anti-raid ochrany.' };
  if (parsed.data.enabled && !parsed.data.alertChannelId) return { ok: false, message: 'Vyber kanál pro upozornění, nebo ochranu vypni.' };
  const resourceError = await validateGuildResources(guildId, [{ id: parsed.data.alertChannelId, types: [0, 5] }]);
  if (resourceError) return { ok: false, message: resourceError };
  try {
    await saveGuildConfig(guildId, { antiRaid: parsed.data as AntiRaidConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Anti-raid ochrana uložena. Bot ji začne používat během pár sekund.' };
})()); }

const starboardSchema = z.object({
  enabled: z.boolean(),
  channelId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  emoji: z.string().trim().min(1).max(64),
  threshold: z.number().int().min(1).max(100),
  allowSelf: z.boolean(),
  ignoredChannelIds: idList,
});

export async function saveStarboard(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = starboardSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace starboardu.' };
  if (parsed.data.enabled && !parsed.data.channelId) return { ok: false, message: 'Vyber kanál pro síň slávy, nebo starboard vypni.' };
  try {
    await saveGuildConfig(guildId, { starboard: parsed.data as StarboardConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Starboard uložen. Bot ho začne používat během pár sekund. ⭐' };
})()); }

// ---------- Dočasné hlasové kanály (join-to-create) ----------
const tempVoiceSchema = z.object({
  enabled: z.boolean(),
  hubChannelId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  categoryId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  nameTemplate: z.string().trim().max(90),
  userLimit: z.number().int().min(0).max(99),
});

export async function saveTempVoice(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = tempVoiceSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace voice kanálů.' };
  if (parsed.data.enabled && !parsed.data.hubChannelId) return { ok: false, message: 'Vyber hub kanál („➕ Vytvořit kanál"), nebo funkci vypni.' };
  try {
    await saveGuildConfig(guildId, { tempVoice: { ...parsed.data, nameTemplate: parsed.data.nameTemplate || '🔊 {user}' } as TempVoiceConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Dočasné voice kanály uloženy. Bot je začne používat během pár sekund. 🔊' };
})()); }

// ---------- Správa příkazů (vypnutí + black-/whitelist rolí) ----------
const commandOverrideSchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(['none', 'blacklist', 'whitelist']),
  roles: z.array(snowflake).max(25),
});
const commandsSchema = z.record(z.string().regex(/^[\w-]{1,32}$/), commandOverrideSchema);

export async function saveCommands(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = commandsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace příkazů.' };
  if (Object.keys(parsed.data).length > 80) return { ok: false, message: 'Příliš mnoho záznamů.' };
  // Ukládáme jen odchylky od výchozího stavu, ať config zbytečně neroste.
  const compact: CommandsConfig = {};
  for (const [name, cc] of Object.entries(parsed.data)) {
    const effectiveMode = cc.roles.length ? cc.mode : 'none';
    if (cc.enabled && effectiveMode === 'none') continue; // výchozí stav
    compact[name] = { enabled: cc.enabled, mode: effectiveMode, roles: effectiveMode === 'none' ? [] : cc.roles };
  }
  try {
    await saveGuildConfig(guildId, { commands: compact });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Nastavení příkazů uloženo. Bot ho načte během pár sekund. ⌨️' };
})()); }

const utilitySchema = z.object({
  remindersEnabled: z.boolean(),
  afkEnabled: z.boolean(),
}).strict();

export async function saveUtilities(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = utilitySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: 'Neplatné nastavení užitečných funkcí.' };
  try {
    await saveGuildConfig(guildId, { utilities: parsed.data as UtilityConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Užitečné funkce uloženy. Bot je začne používat během pár sekund.' };
})()); }

export async function saveLeveling(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = levelingSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace levelingu.' };
  const resourceError = await validateGuildResources(
    guildId,
    [
      { id: parsed.data.levelUpChannelId, types: [0, 5] },
      ...parsed.data.ignoredChannels.map(id => ({ id, types: [0, 5] })),
    ],
    [
      ...parsed.data.roleRewards.map(({ roleId }) => roleId),
      ...parsed.data.xpBoostRoles.map(({ roleId }) => roleId),
      ...parsed.data.noXpRoles,
    ],
  );
  if (resourceError) return { ok: false, message: resourceError };
  try {
    await saveGuildConfig(guildId, { leveling: parsed.data as LevelingConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Leveling uložen. Bot ho začne používat během pár sekund.' };
})()); }
