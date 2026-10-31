'use server';
import { localizeActionResult } from '@/lib/action-locale';
import { assertWebOperational } from '@/lib/executive';
import { validateGuildResources } from '@/lib/guild-resources';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { verifyGuildAccess } from '@/lib/access';
import { saveGuildConfig, type InvitesConfig, type SuggestionsConfig, type WelcomeCardConfig } from '@/lib/redis';

export type FeatureResult = { ok: boolean; message: string };

const snowflake = z.string().regex(/^\d{17,20}$/);
const optionalChannel = z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null);
const TEXT = [0, 5];

async function guard(guildId: string): Promise<FeatureResult | null> {
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };
  return null;
}

async function persist(guildId: string, patch: Parameters<typeof saveGuildConfig>[1], message: string): Promise<FeatureResult> {
  try {
    await saveGuildConfig(guildId, patch);
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message };
}

// ---------- Návrhy ----------
const suggestionsSchema = z.object({
  enabled: z.boolean(),
  channelId: optionalChannel,
  reviewChannelId: optionalChannel,
  archiveChannelId: optionalChannel,
  managerRoleIds: z.array(snowflake).max(25),
  blockedRoleIds: z.array(snowflake).max(25),
  allowAnonymous: z.boolean(),
  allowSelfVote: z.boolean(),
  createThreads: z.boolean(),
  convertMessages: z.boolean(),
  dmAuthor: z.boolean(),
  lockVotesOnDecision: z.boolean(),
  requireReason: z.boolean(),
  cooldownMinutes: z.number().int().min(0).max(1440),
  minLength: z.number().int().min(1).max(500),
  maxLength: z.number().int().min(20).max(2000),
}).strict();

export async function saveSuggestionsAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = suggestionsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: 'Neplatné nastavení návrhů.' };
  const cfg = parsed.data;
  if (cfg.enabled && !cfg.channelId) return { ok: false, message: 'Vyber kanál pro návrhy, nebo funkci vypni.' };
  if (cfg.minLength > cfg.maxLength) return { ok: false, message: 'Minimální délka návrhu nemůže být větší než maximální.' };
  if (cfg.reviewChannelId && cfg.reviewChannelId === cfg.channelId) return { ok: false, message: 'Kanál pro schvalování musí být jiný než veřejný kanál návrhů.' };
  const resourceError = await validateGuildResources(
    guildId,
    [cfg.channelId, cfg.reviewChannelId, cfg.archiveChannelId].map((id) => ({ id, types: TEXT })),
    [...cfg.managerRoleIds, ...cfg.blockedRoleIds],
  );
  if (resourceError) return { ok: false, message: resourceError };
  return persist(guildId, { suggestions: cfg as SuggestionsConfig }, 'Návrhy uloženy. Členové je mohou posílat příkazem /suggest. 💡');
})()); }

// ---------- Pozvánky ----------
const invitesSchema = z.object({
  enabled: z.boolean(),
  logChannelId: optionalChannel,
  fakeAccountDays: z.number().int().min(0).max(90),
  countLeaves: z.boolean(),
  rewards: z.array(z.object({ invites: z.number().int().min(1).max(100000), roleId: snowflake })).max(15),
}).strict();

export async function saveInvitesAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = invitesSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: 'Neplatné nastavení pozvánek.' };
  const cfg = parsed.data;
  const roleIds = cfg.rewards.map((r) => r.roleId);
  if (new Set(roleIds).size !== roleIds.length) return { ok: false, message: 'Každá role může být odměnou jen jednou.' };
  const resourceError = await validateGuildResources(guildId, [{ id: cfg.logChannelId, types: TEXT }], roleIds);
  if (resourceError) return { ok: false, message: resourceError };
  return persist(guildId, { invites: { ...cfg, rewards: [...cfg.rewards].sort((a, b) => a.invites - b.invites) } as InvitesConfig }, 'Sledování pozvánek uloženo. Bot ho začne používat během pár minut. 📨');
})()); }

// ---------- Uvítací obrázek ----------
const welcomeCardSchema = z.object({
  enabled: z.boolean(),
  theme: z.enum(['aurora', 'midnight', 'sunset', 'forest', 'halloween', 'custom']),
  backgroundUrl: z.union([z.literal(''), z.null(), z.string().trim().max(500).url().refine((u) => u.startsWith('https://'))]).transform((v) => v || null),
  accentColor: z.union([z.literal(''), z.null(), z.string().regex(/^#[0-9a-fA-F]{6}$/)]).transform((v) => v || null),
  overline: z.string().trim().max(40),
  title: z.string().trim().max(80),
  subtitle: z.string().trim().max(120),
}).strict();

export async function saveWelcomeCardAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = welcomeCardSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: 'Neplatné nastavení uvítacího obrázku. Odkaz na pozadí musí začínat https://.' };
  const cfg = parsed.data;
  if (cfg.theme === 'custom' && !cfg.backgroundUrl) return { ok: false, message: 'Pro vlastní pozadí vlož odkaz na obrázek (https://…).' };
  return persist(guildId, { welcomeCard: cfg as WelcomeCardConfig }, 'Uvítací obrázek uložen. Uvidíš ho u dalšího nového člena. 🖼️');
})()); }
