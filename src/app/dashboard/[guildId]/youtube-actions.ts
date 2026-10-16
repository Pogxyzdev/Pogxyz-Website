'use server';

import { revalidatePath } from 'next/cache';
import { assertWebOperational } from '@/lib/executive';
import { verifyGuildAccess } from '@/lib/access';
import { getLocale } from '@/lib/i18n-server';
import { getGuildRoles } from '@/lib/discord';
import { validateGuildResources } from '@/lib/guild-resources';
import { saveGuildConfig } from '@/lib/redis';
import { youtubeConfigSchema } from '@/lib/youtube';

export async function saveYouTube(guildId: string, raw: unknown): Promise<{ok: boolean; message: string}> {
  const cs = await getLocale() === 'cs';
  const fail = (cz: string, en: string) => ({ok: false, message: cs ? cz : en});
  await assertWebOperational();
  if (!/^\d{17,20}$/.test(guildId)) return fail('Neplatný server.', 'Invalid server.');
  const access = await verifyGuildAccess(guildId);
  if (!access.ok || !access.botPresent) return fail('Tento server nemůžeš spravovat, nebo na něm bot není.', 'You cannot manage this server, or the bot is not a member.');
  const parsed = youtubeConfigSchema.safeParse(raw);
  if (!parsed.success) return fail('Zkontroluj ID YouTube kanálů, cílové kanály a délku zpráv. Každý YouTube kanál lze přidat jen jednou; zapnutý modul musí mít alespoň jeden aktivní odběr.', 'Check YouTube channel IDs, destination channels and message lengths. Each YouTube channel can be added once; an enabled module needs at least one active subscription.');
  const config = parsed.data;
  if (config.feeds.some(feed => feed.mentionRoleId === guildId)) return fail('Zmínku @everyone použít nelze. Vyber konkrétní roli.', 'You cannot mention @everyone. Choose a specific role.');
  const resources = await validateGuildResources(guildId, config.feeds.map(feed => ({id: feed.discordChannelId, types: [0, 5]})), config.feeds.map(feed => feed.mentionRoleId));
  if (resources) return fail('Některý Discord kanál nebo role už nejsou dostupné. Obnov stránku a vyber je znovu.', 'A Discord channel or role is no longer available. Refresh the page and select it again.');
  try {
    const mentions = config.feeds.flatMap(feed => feed.mentionRoleId ? [feed.mentionRoleId] : []);
    if (mentions.length) {
      const roles = await getGuildRoles(guildId);
      if (mentions.some(id => !roles.some(role => role.id === id && !role.managed))) return fail('Vyber běžnou roli spravovanou tímto serverem.', 'Choose a regular role managed by this server.');
    }
    await saveGuildConfig(guildId, { youtube: config });
  } catch { return fail('Nastavení se nepodařilo uložit. Zkus to znovu.', 'Could not save settings. Please try again.'); }
  revalidatePath(`/dashboard/${guildId}`);
  return {ok: true, message: cs ? 'Oznámení YouTube jsou uložená. První kontrola načte aktuální videa bez jejich odeslání.' : 'YouTube notification settings saved. The first check records existing videos without posting them.'};
}
