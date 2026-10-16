import { getGuildChannels, getGuildRoles } from './discord';

/** Validate server ownership and channel kinds independently of client option lists. */
export async function validateGuildResources(guildId: string, channels: { id?: string | null; types?: number[] }[] = [], roles: (string | null | undefined)[] = []): Promise<string | null> {
  const selectedChannels = channels.filter(c => c.id);
  const selectedRoles = [...new Set(roles.filter((id): id is string => Boolean(id)))];
  try {
    const [availableChannels, availableRoles] = await Promise.all([
      selectedChannels.length ? getGuildChannels(guildId) : [],
      selectedRoles.length ? getGuildRoles(guildId) : [],
    ]);
    if (selectedChannels.some(c => !availableChannels.some(a => a.id === c.id && (!c.types || c.types.includes(a.type))))) return 'Některý kanál neexistuje na tomto serveru nebo má nesprávný typ. Obnov seznam a vyber ho znovu.';
    if (selectedRoles.some(id => !availableRoles.some(r => r.id === id))) return 'Některá role už na tomto serveru neexistuje. Obnov seznam a vyber ji znovu.';
    return null;
  } catch { return 'Seznam kanálů a rolí se nepodařilo ověřit. Zkus uložení znovu.'; }
}
