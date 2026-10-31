import {commandDescription} from './command-descriptions';
import type {Locale} from './i18n';
// Pomocné funkce pro Discord API (server-side).
// Bot token i přístupové tokeny se používají VÝHRADNĚ na serveru.

import { createHash } from 'node:crypto';

const API = 'https://discord.com/api/v10';
const MANAGE_GUILD = 0x20n; // oprávnění „Spravovat server"

export type DiscordGuild = {
  id: string;
  name: string;
  icon: string | null;
  owner?: boolean;
  permissions?: string;
  approximate_member_count?: number;
};

export type SimpleChannel = { id: string; name: string; type: number; position: number; group?: string; color?: number };
export type SimpleRole = { id: string; name: string; managed: boolean; position: number; group?: string; color?: number };

function botHeaders(): HeadersInit | null {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return null;
  return { Authorization: `Bot ${token}` };
}

export function iconUrl(id: string, icon: string | null | undefined, size = 128): string {
  if (icon) return `https://cdn.discordapp.com/icons/${id}/${icon}.png?size=${size}`;
  return `https://cdn.discordapp.com/embed/avatars/0.png`;
}

/** Profil bota (jméno + reálná profilová fotka). */
export async function getBotInfo(): Promise<{ id: string; username: string; avatar: string } | null> {
  const headers = botHeaders();
  if (!headers) return null;
  const res = await fetch(`${API}/users/@me`, { headers, next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res?.ok) return null;
  const u = await res.json();
  const avatar = u.avatar
    ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=1024`
    : `https://cdn.discordapp.com/embed/avatars/0.png`;
  return { id: u.id, username: u.username, avatar };
}

/** Aktuální (reálně zaregistrované) slash příkazy bota. */
export async function getBotCommands(lang:Locale = 'cs'): Promise<{ name: string; description: string }[]> {
  const headers = botHeaders();
  const appId = process.env.DISCORD_CLIENT_ID || process.env.AUTH_DISCORD_ID;
  if (!headers || !appId) return [];
  const res = await fetch(`${API}/applications/${appId}/commands?with_localizations=true`, { headers, next: { revalidate: 300 } });
  if (!res.ok) return [];
  const cmds = await res.json();
  return (cmds as any[]).map((c) => ({ name: c.name, description: commandDescription(c,lang) }));
}

// Krátká cache seznamu serverů uživatele. Endpoint /users/@me/guilds je u
// Discordu silně rate-limitovaný — bez cache „spadne" každé rychlé uložení
// na 429 → prázdný seznam → falešné „nemáš oprávnění".
const userGuildCache = new Map<string, { at: number; data: DiscordGuild[] }>();
const USER_GUILDS_TTL = 60_000;
const tokenKey = (token: string) => createHash('sha256').update(token).digest('hex'); // neukládáme celý token

/**
 * Servery přihlášeného uživatele (přes jeho OAuth token).
 * Vrací `null` při přechodné chybě (rate limit / síť) — odlišíme od
 * skutečně prázdného seznamu, abychom uživateli omylem neupřeli přístup.
 */
export async function getUserGuilds(accessToken: string, options: { fresh?: boolean } = {}): Promise<DiscordGuild[] | null> {
  const key = tokenKey(accessToken);
  const cached = userGuildCache.get(key);
  if (!options.fresh && cached && Date.now() - cached.at < USER_GUILDS_TTL) return cached.data;

  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${API}/users/@me/guilds?with_counts=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      });
    } catch {
      return !options.fresh && cached && Date.now() - cached.at < 300_000 ? cached.data : null;
    }
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}) as { retry_after?: number });
      const waitMs = Math.min((Number(body.retry_after) || 1) * 1000, 3000);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      return !options.fresh && cached && Date.now() - cached.at < 300_000 ? cached.data : null; // pořád limitováno → radši použij starou cache
    }
    if (!res.ok) return !options.fresh && cached && Date.now() - cached.at < 300_000 ? cached.data : null;
    const data = (await res.json()) as DiscordGuild[];
    if (userGuildCache.size >= 2000) userGuildCache.delete(userGuildCache.keys().next().value!);
    userGuildCache.set(key, { at: Date.now(), data });
    return data;
  }
  return !options.fresh && cached && Date.now() - cached.at < 300_000 ? cached.data : null;
}

/** Může uživatel spravovat tento server? (vlastník nebo Manage Guild) */
export function canManage(guild: DiscordGuild): boolean {
  if (guild.owner) return true;
  try {
    return (BigInt(guild.permissions ?? '0') & (MANAGE_GUILD | 0x8n)) !== 0n;
  } catch {
    return false;
  }
}

export async function getGuildChannels(guildId: string): Promise<SimpleChannel[]> {
  const headers = botHeaders();
  if (!headers) return [];
  const res = await fetch(`${API}/guilds/${guildId}/channels`, { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const ch = await res.json();
  return (ch as any[]).map((c) => ({ id: c.id, name: c.name, type: c.type, position: c.position, group: ch.find((p: any) => p.id === c.parent_id)?.name }));
}

/** Role ID daného člena na serveru (přes bot token). null = chyba/bot není na serveru, [] = není členem. */
export async function getGuildMemberRoles(guildId: string, userId: string): Promise<string[] | null> {
  const headers = botHeaders();
  if (!headers) return null;
  const res = await fetch(`${API}/guilds/${guildId}/members/${userId}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return []; // uživatel není na serveru
  if (!res.ok) return null; // bot na serveru není / jiná chyba
  const m = await res.json();
  return Array.isArray(m.roles) ? (m.roles as string[]) : [];
}

export async function getGuildRoles(guildId: string): Promise<SimpleRole[]> {
  const headers = botHeaders();
  if (!headers) return [];
  const res = await fetch(`${API}/guilds/${guildId}/roles`, { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const roles = await res.json();
  return (roles as any[])
    .map((r) => ({ id: r.id, name: r.name, managed: r.managed, position: r.position, color: r.color }))
    .filter((r) => r.name !== '@everyone')
    .sort((a, b) => b.position - a.position);
}

// Jména a avatary pro žebříčky (bot token). Krátká cache, ať se Discord neptáme při každém načtení.
const userProfileCache = new Map<string, { at: number; data: { id: string; name: string; avatar: string } }>();
export async function getUserProfiles(ids: string[]): Promise<Record<string, { id: string; name: string; avatar: string }>> {
  const headers = botHeaders();
  const out: Record<string, { id: string; name: string; avatar: string }> = {};
  const fallback = (id: string) => ({ id, name: `…${id.slice(-4)}`, avatar: `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(id) >> 22n) % 6}.png` });
  await Promise.all(ids.filter((id) => /^\d{17,20}$/.test(id)).slice(0, 25).map(async (id) => {
    const cached = userProfileCache.get(id);
    if (cached && Date.now() - cached.at < 600_000) { out[id] = cached.data; return; }
    if (!headers) { out[id] = fallback(id); return; }
    try {
      const res = await fetch(`${API}/users/${id}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) });
      if (!res.ok) { out[id] = fallback(id); return; }
      const u = await res.json();
      const data = { id, name: u.global_name || u.username || fallback(id).name, avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${id}/${u.avatar}.png?size=64` : fallback(id).avatar };
      if (userProfileCache.size > 2000) userProfileCache.clear();
      userProfileCache.set(id, { at: Date.now(), data });
      out[id] = data;
    } catch { out[id] = fallback(id); }
  }));
  return out;
}
