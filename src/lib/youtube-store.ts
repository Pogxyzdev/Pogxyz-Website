import { redisClient } from './redis';
import { YOUTUBE_CHANNEL_ID, type YouTubeConfig } from './youtube';

export type YouTubeHealth = { checkedAt: number | null; lastSentAt: number | null; lastError: string | null };
const errorCodes = new Set(['feed_unavailable', 'invalid_feed', 'channel_unavailable', 'missing_permissions', 'role_unavailable', 'delivery_uncertain', 'storage_unavailable']);

/** Call only after verifying the viewer can manage this guild. */
export async function getYouTubeHealth(guildId: string, config?: YouTubeConfig): Promise<Record<string, YouTubeHealth>> {
  if (!/^\d{17,20}$/.test(guildId)) return {};
  const entries = await Promise.all((config?.feeds ?? []).slice(0, 5).filter(feed => YOUTUBE_CHANNEL_ID.test(feed.channelId)).map(async feed => {
    try {
      const value = await redisClient().get<Record<string, unknown>>(`pogxyz:youtube:feed:${guildId}:${feed.channelId}`);
      const timestamp = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 8.64e15 ? v : null;
      return [feed.channelId, { checkedAt: timestamp(value?.checkedAt), lastSentAt: timestamp(value?.lastSentAt), lastError: typeof value?.lastError === 'string' && errorCodes.has(value.lastError) ? value.lastError : null }] as const;
    } catch { return [feed.channelId, {checkedAt: null, lastSentAt: null, lastError: 'storage_unavailable'}] as const; }
  }));
  return Object.fromEntries(entries);
}
