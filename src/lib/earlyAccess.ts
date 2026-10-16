import { auth } from '@/auth';
import { staffIds } from '@/lib/staff';
import { getGuildMemberRoles } from '@/lib/discord';

/**
 * Role, které odemykají Early Access (typicky Ko-fi Patron/Premium role,
 * které přiděluje Ko-fi bot na support serveru).
 * Nastav na Vercelu: EARLY_ACCESS_ROLE_IDS=id1,id2  a  EARLY_ACCESS_GUILD_ID=<server>
 */
export function earlyAccessRoleIds(): string[] {
  return (process.env.EARLY_ACCESS_ROLE_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d{17,20}$/.test(s));
}

export type EarlyAccessCheck =
  | { state: 'guest' } // nepřihlášen
  | { state: 'granted'; reason: 'staff' | 'subscriber'; name: string | null }
  | { state: 'denied'; name: string | null; misconfigured: boolean };

/**
 * Ověří přístup do Early Access. VŽDY server-side.
 * Pustí dál, když je uživatel: (a) globální staff (STAFF_IDS), nebo
 * (b) má aspoň jednu z EARLY_ACCESS_ROLE_IDS na EARLY_ACCESS_GUILD_ID.
 * Fail-closed: při chybějící konfiguraci / chybě API přístup NEPUSTÍ.
 */
export async function verifyEarlyAccess(): Promise<EarlyAccessCheck> {
  const session = await auth();
  if (!session?.discordId) return { state: 'guest' };

  const name = session.user?.name ?? null;

  // 1) Globální staff bota má vždy přístup.
  if (staffIds().includes(session.discordId)) {
    return { state: 'granted', reason: 'staff', name };
  }

  // 2) Předplatitelská role na support serveru.
  const guildId = (process.env.EARLY_ACCESS_GUILD_ID ?? '').trim();
  const roleIds = earlyAccessRoleIds();
  const misconfigured = !/^\d{17,20}$/.test(guildId) || roleIds.length === 0;

  if (!misconfigured) {
    const memberRoles = await getGuildMemberRoles(guildId, session.discordId);
    if (memberRoles && memberRoles.some((r) => roleIds.includes(r))) {
      return { state: 'granted', reason: 'subscriber', name };
    }
  }

  return { state: 'denied', name, misconfigured };
}
