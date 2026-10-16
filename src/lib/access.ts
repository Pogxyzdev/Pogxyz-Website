import { auth } from '@/auth';
import { getUserGuilds, canManage, type DiscordGuild } from './discord';
import { getBotGuildIds } from './redis';

/** Vrátí servery, které uživatel může spravovat, rozdělené podle přítomnosti bota. */
export async function getManageableGuilds() {
  const session = await auth();
  if (!session?.accessToken) return null;
  const [userGuilds, botIds] = await Promise.all([getUserGuilds(session.accessToken), getBotGuildIds()]);
  // Přechodná chyba (rate limit) — nevyhazujeme uživatele, jen prázdný seznam.
  const manageable = (userGuilds ?? []).filter(canManage);
  const botSet = new Set(botIds);
  return {
    session,
    withBot: manageable.filter((g) => botSet.has(g.id)),
    withoutBot: manageable.filter((g) => !botSet.has(g.id)),
  };
}

type AccessResult =
  | { ok: false; reason: 'unauthorized' | 'forbidden' | 'error' }
  | { ok: true; guild: DiscordGuild; botPresent: boolean };

/**
 * Ověří, že přihlášený uživatel SKUTEČNĚ smí spravovat daný server.
 * Vždy se ověřuje na serveru (ochrana proti IDOR) — klientovi se nevěří.
 */
export async function verifyGuildAccess(guildId: string): Promise<AccessResult> {
  if (!/^\d{17,20}$/.test(guildId)) return { ok: false, reason: 'forbidden' };
  try {
  const session = await auth();
  if (!session?.accessToken) return { ok: false, reason: 'unauthorized' };
  const [userGuilds, botIds] = await Promise.all([getUserGuilds(session.accessToken, { fresh: true }), getBotGuildIds()]);
  // null = Discord byl chvíli zaneprázdněný (rate limit) — NErovná se „nemáš oprávnění".
  if (userGuilds === null) return { ok: false, reason: 'error' };
  const guild = userGuilds.find((g) => g.id === guildId);
  if (!guild || !canManage(guild)) return { ok: false, reason: 'forbidden' };
  return { ok: true, guild, botPresent: botIds.includes(guildId) };
  } catch { return { ok: false, reason: 'error' }; }
}
