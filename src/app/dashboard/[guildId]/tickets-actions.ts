'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { validateGuildResources } from '@/lib/guild-resources';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { verifyGuildAccess } from '@/lib/access';
import { saveGuildConfig, enqueueTicketDeploy, type TicketsConfig } from '@/lib/redis';

export type ActionResult = { ok: boolean; message: string };

const idRe = /^\d{17,20}$/;
const id = z.union([z.literal(''), z.null(), z.string().regex(idRe)]).transform((v) => (v ? v : null));

const question = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1, 'Otázka musí mít název.').max(45),
  style: z.enum(['short', 'paragraph']),
  required: z.boolean(),
  placeholder: z.string().max(100).optional().default(''),
  max: z.number().int().min(1).max(1000).optional().default(500),
});

const url = z.string().max(500).optional().default('').refine((v) => !v || /^https?:\/\/\S+$/i.test(v), 'Neplatná URL (musí začínat http:// nebo https://).');

const embed = z.object({
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional().default('#8b5cf6'),
  title: z.string().max(256).optional().default(''),
  description: z.string().max(4000).optional().default(''),
  thumbnailUrl: url,
  imageUrl: url,
  footerText: z.string().max(2048).optional().default(''),
  footerIconUrl: url,
}).refine(e=>e.title.length+e.description.length+e.footerText.length<=6000, 'Embed může mít nejvýše 6000 znaků.').optional();

const type = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1, 'Typ ticketu musí mít název.').max(80),
  emoji: z.string().max(16).optional().default(''),
  buttonStyle: z.enum(['primary', 'secondary', 'success', 'danger']),
  categoryId: id,
  supportRoleId: id,
  logChannelId: id.optional(),
  welcome: z.string().max(1000).optional().default(''),
  embed,
  questions: z.array(question).max(5),
  allowedRoles: z.array(z.string().regex(idRe)).max(30).optional().default([]),
  blockedRoles: z.array(z.string().regex(idRe)).max(30).optional().default([]),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Čas ve formátu HH:MM.');
const supportDay = z.object({ closed: z.boolean(), from: hhmm, to: hhmm });
const supportHours = z.object({
  enabled: z.boolean(),
  timezone: z.string().min(1).max(64).refine(v=>{try{new Intl.DateTimeFormat('en',{timeZone:v});return true;}catch{return false;}}, 'Neplatné časové pásmo.'),
  days: z.array(supportDay).length(7),
  message: z.string().max(2000),
}).optional();

const panel = z.object({
  id: z.string().min(1).max(40),
  title: z.string().trim().max(256),
  description: z.string().max(3000),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional().default('#8b5cf6'),
  typeIds: z.array(z.string().max(40)).max(5),
  channelId: id.optional(),
  messageId: id.optional(),
});

const schema = z.object({
  enabled: z.boolean(),
  types: z.array(type).max(6, 'Maximálně 6 typů ticketů.'),
  panels: z.array(panel).max(4, 'Maximálně 4 panely.'),
  allowRename: z.boolean().optional().default(false),
  closePermission: z.enum(['everyone', 'support']).optional().default('everyone'),
  autoCloseHours: z.number().int().min(0).max(720).optional().default(0),
  supportHours,
});

async function checkTickets(guildId: string, tickets: TicketsConfig) {
  const types=tickets.types, panels=tickets.panels;
  if (new Set(types.map(t=>t.id)).size!==types.length || new Set(panels.map(p=>p.id)).size!==panels.length) return 'ID typů a panelů se nesmí opakovat.';
  if (types.some(t=>new Set(t.questions.map(q=>q.id)).size!==t.questions.length)) return 'ID otázek se nesmí opakovat.';
  if (panels.some(p=>new Set(p.typeIds).size!==p.typeIds.length || p.typeIds.some(id=>!types.some(t=>t.id===id)))) return 'Panel obsahuje neplatný nebo opakovaný typ ticketu.';
  return validateGuildResources(guildId,[...types.flatMap(t=>[{id:t.categoryId,types:[4]},{id:t.logChannelId,types:[0,5]}]),...panels.map(p=>({id:p.channelId,types:[0,5]}))],types.flatMap(t=>[t.supportRoleId,...(t.allowedRoles??[]),...(t.blockedRoles??[])]));
}

export async function saveTickets(guildId: string, raw: unknown): Promise<ActionResult> { return localizeActionResult(await (async (): Promise<ActionResult> => {
  await assertWebOperational();
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace ticketů.' };
  }

  const resourceError = await checkTickets(guildId, parsed.data as TicketsConfig);
  if (resourceError) return {ok:false,message:resourceError};
  try {
    await saveGuildConfig(guildId, { tickets: parsed.data as TicketsConfig });
  } catch {
    return { ok: false, message: 'Uložení selhalo (databáze nedostupná). Zkus to znovu.' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Ticket nastavení uloženo.' };
})()); }

// Uloží konfiguraci a zařadí panel k nasazení do vybraného kanálu.
export async function deployPanel(guildId: string, tickets: unknown, panelId: string, channelId: string): Promise<ActionResult> { return localizeActionResult(await (async (): Promise<ActionResult> => {
  await assertWebOperational();
  const access = await verifyGuildAccess(guildId);
  if (!access.ok) return { ok: false, message: access.reason === 'error' ? 'Discord byl chvíli zaneprázdněný — zkus to prosím znovu.' : 'Nemáš oprávnění tento server spravovat.' };
  if (!access.botPresent) return { ok: false, message: 'Bot na tomto serveru není.' };
  if (!idRe.test(channelId)) return { ok: false, message: 'Vyber platný kanál.' };

  const parsed = schema.safeParse(tickets);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Neplatná konfigurace.' };
  if (!parsed.data.panels.some((p) => p.id === panelId)) return { ok: false, message: 'Panel nebyl nalezen.' };

  const resourceError = await checkTickets(guildId, parsed.data as TicketsConfig) || await validateGuildResources(guildId,[{id:channelId,types:[0,5]}]);
  if (resourceError) return {ok:false,message:resourceError};
  try {
    // Uložíme aktuální stav (aby bot nasadil přesně to, co je na obrazovce),
    // a zařadíme deploy do fronty.
    await saveGuildConfig(guildId, { tickets: parsed.data as TicketsConfig });
    await enqueueTicketDeploy({ guildId, panelId, channelId, ts: Date.now() });
  } catch {
    return { ok: false, message: 'Nasazení se nepodařilo zařadit. Zkus to znovu.' };
  }
  revalidatePath(`/dashboard/${guildId}`);
  return { ok: true, message: 'Panel se během pár sekund objeví ve vybraném kanálu. 🎫' };
})()); }
