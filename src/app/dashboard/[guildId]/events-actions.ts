'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getGuildChannels, getGuildRoles } from '@/lib/discord';
import { verifyGuildAccess } from '@/lib/access';
import {
  getGuildConfig, saveEventsEco, saveEventsAchievements, saveEventsGuildSettings,
  saveSeasonalConfig, getSeasonalAvailability,
  type EventsAchievementDef, type SeasonalEvent,
} from '@/lib/redis';

export type FeatureResult = { ok: boolean; message: string };

const snowflake = z.string().regex(/^\d{17,20}$/);

async function guard(guildId: string): Promise<FeatureResult | null> {
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Pogxyz na tomto serveru není.' };
  return null;
}

// Stejné stropy jako ECO_LIMITS v botovi — bot si je při čtení ještě jednou vynutí.
const ecoSchema = z.object({
  enabled: z.boolean(),
  currency: z.string().trim().min(1).max(64),
  currencyName: z.string().trim().min(1).max(30),
  startBalance: z.number().int().min(0).max(10_000),
  dailyAmount: z.number().int().min(1).max(20_000),
  dailyStreakBonus: z.number().int().min(0).max(2_000),
  weeklyAmount: z.number().int().min(1).max(100_000),
  workMin: z.number().int().min(1).max(50_000),
  workMax: z.number().int().min(1).max(50_000),
  workCooldownMin: z.number().int().min(5).max(1440),
  begMin: z.number().int().min(1).max(5_000),
  begMax: z.number().int().min(1).max(5_000),
  begCooldownMin: z.number().int().min(1).max(120),
  robEnabled: z.boolean(),
  robChance: z.number().int().min(1).max(90),
  robMaxStealPct: z.number().int().min(1).max(75),
  robFinePct: z.number().int().min(0).max(75),
  robCooldownMin: z.number().int().min(10).max(1440),
  betMin: z.number().int().min(1).max(1_000),
  betMax: z.number().int().min(100).max(500_000),
  dropsEnabled: z.boolean(),
  dropMin: z.number().int().min(1).max(5_000),
  dropMax: z.number().int().min(1).max(20_000),
  dropChance: z.number().int().min(1).max(50),
  dropMinActive: z.number().int().min(2).max(20),
  dropCooldownMin: z.number().int().min(1).max(120),
  dropChannelIds: z.array(snowflake).max(10),
});

export async function saveEventsEcoAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = ecoSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace ekonomiky.' };
  const d = parsed.data;
  const resources = await validateResources(guildId,d.dropChannelIds,[]);
  if(resources) return resources;
  if (d.workMin > d.workMax) return { ok: false, message: 'Práce: minimum nesmí být větší než maximum.' };
  if (d.begMin > d.begMax) return { ok: false, message: 'Žebrání: minimum nesmí být větší než maximum.' };
  if (d.betMin > d.betMax) return { ok: false, message: 'Sázky: minimum nesmí být větší než maximum.' };
  if (d.dropMin > d.dropMax) return { ok: false, message: 'Dropy: minimum nesmí být větší než maximum.' };
  try {
    await saveEventsEco(guildId, d);
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Ekonomika uložena. Pogxyz ji načte do ~15 sekund. 💰' };
})()); }

const HEX = /^#[0-9a-f]{6}$/i;
const giveawaySchema = z.object({
  managerRoleId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  color: z.string().regex(HEX, 'Barva musí být hex, např. #8b5cf6'),
  emoji: z.string().trim().min(1).max(64),
  pingRoleId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  logChannelId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
  dmWinners: z.boolean(),
  bonusRoles: z.array(z.object({ roleId: snowflake, extra: z.number().int().min(1).max(9) })).max(10),
  eventGiveRoleIds: z.array(snowflake).max(20),
  eventRemoveRoleIds: z.array(snowflake).max(20),
});

export async function saveEventsGiveawayAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = giveawaySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatné nastavení giveawayí.' };
  try {
    const d=parsed.data;
    const resources=await validateResources(guildId,d.logChannelId?[d.logChannelId]:[],[
      d.managerRoleId,
      d.pingRoleId,
      ...d.bonusRoles.map(r=>r.roleId),
      ...d.eventGiveRoleIds,
      ...d.eventRemoveRoleIds,
    ].filter((x):x is string=>Boolean(x)));
    if(resources) return resources;
    await saveEventsGuildSettings(guildId, { ...parsed.data, color: parsed.data.color.toLowerCase() });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Nastavení giveawayí uloženo. 🎉' };
})()); }

/** Prefix textových příkazů Pogxyza (prázdné = výchozí „e!"). */
export async function saveEventsPrefixAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = z.union([z.literal(''), z.string().trim().regex(/^\S{1,5}$/, 'Prefix: 1–5 znaků bez mezer.')]).safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatný prefix.' };
  try {
    const mainConfig=await getGuildConfig(guildId);
    if((parsed.data||'e!').toLowerCase()===(mainConfig?.prefix||'!').toLowerCase())return {ok:false,message:'Herní prefix musí být odlišný od hlavního prefixu. / Game prefix must differ from the main prefix.'};
    await saveEventsGuildSettings(guildId, { prefix: parsed.data || null });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: parsed.data ? `Prefix nastaven na \`${parsed.data}\`. ⌨️` : 'Prefix vrácen na výchozí `e!`.' };
})()); }

// ---------- Sezónní eventy (event creator) ----------
const seasonalTriggerSchema = z.object({
  id: z.string().trim().min(1).max(40),
  phrase: z.string().trim().min(1, 'Fráze nesmí být prázdná.').max(190),
  match: z.enum(['exact', 'contains']),
  reward: z.number().int().min(1).max(100_000).optional(),
  rewardMin: z.number().int().min(1).max(100_000).optional(),
  rewardMax: z.number().int().min(1).max(100_000).optional(),
  cooldownMin: z.number().int().min(0).max(1440),
}).refine((trigger) => {
  const hasReward = trigger.reward !== undefined || trigger.rewardMin !== undefined || trigger.rewardMax !== undefined;
  if (!hasReward) return false;
  const min = trigger.rewardMin ?? trigger.reward ?? 1;
  const max = trigger.rewardMax ?? trigger.reward ?? min;
  return min <= max;
}, {
  message: 'Minimální odměna nesmí být větší než maximální.',
  path: ['rewardMin'],
});
const seasonalEventSchema = z.object({
  id: z.string().trim().min(1).max(40),
  template: z.enum(['xmas', 'easter', 'halloween']),
  startsAt: z.number().int().min(0).max(8640000000000000).nullable().optional(),
  endsAt: z.number().int().min(0).max(8640000000000000).nullable().optional(),
  dailyCap: z.number().int().min(0).max(1000000).default(0),
  enabled: z.boolean(),
  name: z.string().trim().min(1, 'Event potřebuje název.').max(60),
  currencyEmoji: z.string().trim().min(1).max(64),
  currencyName: z.string().trim().min(1).max(30),
  reactEmoji: z.string().trim().max(64),
  channelIds: z.array(snowflake).max(15),
  giveRoleIds: z.array(snowflake).max(20).default([]),
  removeRoleIds: z.array(snowflake).max(20).default([]),
  triggers: z.array(seasonalTriggerSchema).min(1, 'Event potřebuje aspoň jednu frázi.').max(10),
  leaderboard: z.object({
    channelId: z.union([z.literal(''), z.null(), snowflake]).transform((v) => v || null),
    title: z.string().trim().min(1).max(80),
    color: z.string().regex(HEX, 'Barva musí být hex, např. #ef4444'),
    style: z.enum(['festive', 'classic', 'minimal']),
    top: z.number().int().min(3).max(20),
    showBars: z.boolean(),
    updateMin: z.number().int().min(2).max(120),
    footerText: z.string().trim().max(120),
  }),
});
const seasonalSchema = z.array(seasonalEventSchema).max(6);

export async function saveSeasonalEventsAction(guildId: string, raw: unknown): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  const parsed = seasonalSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace eventů.' };
  const ids = new Set(parsed.data.map((e) => e.id));
  if (ids.size !== parsed.data.length) return { ok: false, message: 'ID eventů se nesmí opakovat.' };
  const normalizedEvents = parsed.data.map((e) => ({
    ...e,
    triggers: e.triggers.map((t) => {
      const min = t.rewardMin ?? t.reward ?? 1;
      const max = t.rewardMax ?? t.reward ?? min;
      return {
        ...t,
        reward: min,
        rewardMin: min,
        rewardMax: max,
      };
    }),
    leaderboard: { ...e.leaderboard, color: e.leaderboard.color.toLowerCase() },
  }));
  // Dostupnost šablon řídí staff — vypnutou šablonu jde uložit (event zůstane
  // pozastavený), ale upozorníme na to v odpovědi.
  for(const e of normalizedEvents){
    if(e.startsAt && e.endsAt && e.startsAt>=e.endsAt)return {ok:false,message:'Konec eventu musí být po jeho začátku. / End must follow start.'};
    if(new Set(e.triggers.map(t=>t.id)).size!==e.triggers.length)return {ok:false,message:'ID frází se nesmí opakovat. / Trigger IDs must be unique.'};
  }
  const resources=await validateResources(
    guildId,
    normalizedEvents.flatMap((e) => [...e.channelIds, ...(e.leaderboard.channelId ? [e.leaderboard.channelId] : [])]),
    normalizedEvents.flatMap((e) => [...(e.giveRoleIds ?? []), ...(e.removeRoleIds ?? [])]),
  );
  if(resources)return resources;
  const availability = await getSeasonalAvailability();
  const paused = normalizedEvents.filter((e) => e.enabled && !availability[e.template]).length;
  try {
    await saveSeasonalConfig(guildId, { events: normalizedEvents as SeasonalEvent[] });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return {
    ok: true,
    message: paused
      ? `Eventy uloženy. ⚠️ ${paused === 1 ? 'Jeden event používá šablonu, kterou staff zrovna vypnul — poběží, až ji zase zapne.' : `${paused} eventy používají šablony, které staff zrovna vypnul.`}`
      : 'Eventy uloženy. Bot je načte do minuty. 🎉',
  };
})()); }

const ACH_METRICS = ['works', 'begs', 'dailies', 'streakMax', 'gamblePlays', 'gambleWins', 'robWins', 'gwJoins', 'gwWins', 'drops', 'earned'] as const;
const achSchema = z.array(
  z.object({
    id: z.string().trim().min(1).max(40),
    name: z.string().trim().min(1).max(60),
    emoji: z.string().trim().min(1).max(8),
    metric: z.enum(ACH_METRICS),
    target: z.number().int().min(1).max(1_000_000),
    reward: z.number().int().min(0).max(100_000),
    type: z.enum(['achievement', 'daily']),
  })
).max(30);

export async function saveEventsAchievementsAction(guildId: string, raw: unknown, resetToDefaults = false): Promise<FeatureResult> { return localizeActionResult(await (async (): Promise<FeatureResult> => {
  await assertWebOperational();
  const denied = await guard(guildId);
  if (denied) return denied;
  if (resetToDefaults) {
    try {
      await saveEventsAchievements(guildId, null);
    } catch {
      return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
    }
    revalidatePath(`/dashboard/${guildId}`);
    return { ok: true, message: 'Achievementy vráceny na výchozí sadu. 🏆' };
  }
  const parsed = achSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná definice achievementů.' };
  if (!parsed.data.length) return { ok: false, message: 'Seznam nesmí být prázdný — použij „Vrátit výchozí", pokud chceš reset.' };
  const ids = new Set(parsed.data.map((a) => a.id));
  if (ids.size !== parsed.data.length) return { ok: false, message: 'ID achievementů se nesmí opakovat.' };
  try {
    await saveEventsAchievements(guildId, parsed.data as EventsAchievementDef[]);
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná).' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Achievementy a questy uloženy. Bot je načte do minuty. 🏆' };
})()); }

async function validateResources(guildId:string, channelIds:string[], roleIds:string[]):Promise<FeatureResult|null>{
  try {
    const [channels,roles]=await Promise.all([channelIds.length?getGuildChannels(guildId):[],roleIds.length?getGuildRoles(guildId):[]]);
    if(channelIds.some(id=>!channels.some(c=>c.id===id && [0,5].includes(c.type))) || roleIds.some(id=>!roles.some(r=>r.id===id)))
      return {ok:false,message:'Vybraný kanál nebo role není na tomto serveru dostupná. Obnov stránku a výběr zkontroluj. / Selected channel or role is unavailable. Refresh and check your selection.'};
    return null;
  }catch{return {ok:false,message:'Ověření kanálů a rolí selhalo. Zkus to znovu. / Could not verify channels and roles. Please retry.'};}
}
