'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { verifyGuildAccess } from '@/lib/access';
import { saveGuildConfig, type GuildConfig } from '@/lib/redis';
import { validateGuildResources } from '@/lib/guild-resources';

export type SaveState = { ok: boolean; message: string } | null;

const id = z.union([z.literal(''), z.string().regex(/^\d{17,20}$/, 'Neplatné ID.')]);
const text = z.string().max(500, 'Zpráva může mít max. 500 znaků.');

// Textová / ID pole — ukládají se JEN pole přítomná ve formData,
// aby si formuláře v různých panelech dashboardu navzájem nemazaly hodnoty.
const FIELDS: Record<string, z.ZodType<string>> = {
  modLogChannelId: id,
  moderatorRoleId: id,
  ticketCategoryId: id,
  ticketSupportRole: id,
  ticketLogChannelId: id,
  ticketWelcome: text,
  prefix: z.union([z.literal(''), z.string().regex(/^\S{1,5}$/, 'Prefix: 1–5 znaků bez mezer.')]),
  botLang: z.string().regex(/^(cs|en)$/, 'Neplatný jazyk.'),
  welcomeChannelId: id,
  welcomeMessage: text,
  leaveChannelId: id,
  leaveMessage: text,
  autoroleId: id,
};

// Přepínače (boolean) — ukládají se jako true/false, ne string.
const BOOL_FIELDS = ['ticketsEnabled'] as const;

export async function saveConfig(guildId: string, _prev: SaveState, formData: FormData): Promise<SaveState> { return localizeActionResult(await (async (): Promise<SaveState> => {
  await assertWebOperational();
  if (!/^\d{17,20}$/.test(guildId)) return { ok: false, message: 'Neplatný server.' };
  // Ochrana proti IDOR — vždy ověříme na serveru.
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) {
    return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  }
  if (!access.botPresent) {
    return { ok: false, message: 'Bot na tomto serveru není.' };
  }

  const patch: Partial<GuildConfig> = {};

  for (const [key, schema] of Object.entries(FIELDS)) {
    const raw = formData.get(key);
    if (raw === null) continue; // pole není součástí tohoto formuláře
    const parsed = schema.safeParse(typeof raw === 'string' ? raw.trim() : raw);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná data formuláře.' };
    }
    // Prázdný výběr ukládáme jako null
    (patch as Record<string, string | null>)[key] = parsed.data === '' ? null : parsed.data;
  }

  for (const key of BOOL_FIELDS) {
    const raw = formData.get(key);
    if (raw === null) continue;
    if (typeof raw !== 'string' || !['on', 'off', 'true', 'false'].includes(raw)) return { ok: false, message: 'Neplatná hodnota přepínače.' };
    (patch as Record<string, boolean>)[key] = raw === 'on' || raw === 'true';
  }

  // Moderace 2.0 — auto-eskalace varování (posílá se jako JSON v skrytém poli).
  const rawMod = formData.get('moderationAutoActions');
  if (rawMod !== null) {
    if (typeof rawMod !== 'string' || rawMod.length > 5000) return { ok: false, message: 'Neplatná data auto-akcí.' };
    let json: unknown;
    try {
      json = JSON.parse(String(rawMod) || '[]');
    } catch {
      return { ok: false, message: 'Neplatná data auto-akcí.' };
    }
    const modSchema = z
      .array(
        z.object({
          warns: z.number().int().min(1).max(50),
          action: z.enum(['mute', 'kick', 'ban']),
          durationMin: z.number().int().min(1).max(40320).optional(),
        }),
      )
      .max(10, 'Maximálně 10 prahů.');
    const parsedMod = modSchema.safeParse(json);
    if (!parsedMod.success) {
      return { ok: false, message: parsedMod.error.issues[0]?.message ?? 'Neplatná konfigurace auto-akcí.' };
    }
    patch.moderation = { autoActions: parsedMod.data };
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, message: 'Není co uložit.' };
  }

  try {
    await saveGuildConfig(guildId, patch);
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná). Zkus to znovu.' };
  }

  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Nastavení uloženo. Bot ho začne používat během pár sekund.' };
})()); }

const musicSchema = z.object({
  enabled: z.boolean(),
  commandChannelId: z.string().regex(/^\d{17,20}$/).nullable(),
  djRoleId: z.string().regex(/^\d{17,20}$/).nullable(),
  maxQueueSize: z.number().int().min(1).max(100),
  allowLinks: z.boolean(),
});

export async function saveMusicConfig(guildId: string, input: unknown): Promise<{ ok: boolean; message: string }> {
  await assertWebOperational();
  if (!/^\d{17,20}$/.test(guildId)) return { ok: false, message: 'Neplatný server.' };
  const access = await verifyGuildAccess(guildId);
  if (!access.ok || !access.botPresent) return { ok: false, message: 'Nemáš oprávnění spravovat tento server nebo na něm bot není.' };

  const parsed = musicSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatné nastavení hudby.' };

  try {
    await saveGuildConfig(guildId, { music: parsed.data });
  } catch {
    return { ok: false, message: 'Uložení hudebního nastavení selhalo. Zkus to znovu.' };
  }

  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Nastavení hudby bylo uloženo.' };
}

const staffShiftsSchema = z.object({
  enabled: z.boolean(),
  aTeamRoleId: id.nullable(),
  shiftRoleId: id.nullable(),
  logChannelId: id.nullable(),
  boardChannelId: id.nullable(),
  announcementEnabled: z.boolean(),
  announcementChannelId: id.nullable(),
});

export async function saveStaffShiftsConfig(guildId: string, input: unknown): Promise<{ ok: boolean; message: string }> {
  await assertWebOperational();
  if (!/^\d{17,20}$/.test(guildId)) return { ok: false, message: 'Neplatný server.' };
  const access = await verifyGuildAccess(guildId);
  if (!access.ok || !access.botPresent) return { ok: false, message: 'Nemáš oprávnění spravovat tento server nebo na něm bot není.' };

  const parsed = staffShiftsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatné nastavení směn.' };
  const settings = parsed.data;
  if (settings.enabled && (!settings.aTeamRoleId || !settings.shiftRoleId || !settings.logChannelId || !settings.boardChannelId)) {
    return { ok: false, message: 'Před zapnutím vyber A-team roli, služební roli, logovací kanál a kanál denního přehledu.' };
  }
  if (settings.enabled && (settings.aTeamRoleId === guildId || settings.shiftRoleId === guildId)) {
    return { ok: false, message: 'Roli @everyone nelze použít jako A-team ani služební roli.' };
  }
  if (settings.enabled && settings.aTeamRoleId && settings.aTeamRoleId === settings.shiftRoleId) {
    return { ok: false, message: 'A-team role a služební role musí být dvě různé role.' };
  }
  if (settings.announcementEnabled && !settings.announcementChannelId) {
    return { ok: false, message: 'Pro oznámení online moderátora nejdřív vyber kanál.' };
  }

  const resourceError = await validateGuildResources(
    guildId,
    [
      { id: settings.logChannelId, types: [0, 5] },
      { id: settings.boardChannelId, types: [0, 5] },
      { id: settings.announcementChannelId, types: [0, 5] },
    ],
    [settings.aTeamRoleId, settings.shiftRoleId],
  );
  if (resourceError) return { ok: false, message: resourceError };

  try {
    await saveGuildConfig(guildId, { staffShifts: settings });
  } catch {
    return { ok: false, message: 'Uložení nastavení směn selhalo. Zkus to znovu.' };
  }

  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Nastavení staff směn bylo uloženo.' };
}
