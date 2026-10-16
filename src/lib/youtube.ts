import { z } from 'zod';

export const YOUTUBE_CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
export const YOUTUBE_MAX_FEEDS = 5;

/** Accept only a channel ID or its canonical YouTube URL, never arbitrary URLs. */
export function normalizeYouTubeChannel(value: string): string {
  const input = value.trim();
  if (YOUTUBE_CHANNEL_ID.test(input)) return input;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || !['youtube.com', 'www.youtube.com'].includes(url.hostname) || url.username || url.password || url.port) return input;
    const match = url.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/);
    return match?.[1] ?? input;
  } catch { return input; }
}

const snowflake = z.string().regex(/^\d{17,20}$/);
export const youtubeConfigSchema = z.object({
  enabled: z.boolean(),
  feeds: z.array(z.object({
    channelId: z.string().max(300).transform(normalizeYouTubeChannel).pipe(z.string().regex(YOUTUBE_CHANNEL_ID)),
    discordChannelId: snowflake,
    mentionRoleId: z.union([snowflake, z.literal(''), z.null()]).transform(value => value || null),
    message: z.string().trim().max(500),
    enabled: z.boolean(),
  }).strict()).max(YOUTUBE_MAX_FEEDS),
}).strict().superRefine((value, context) => {
  if (new Set(value.feeds.map(feed => feed.channelId)).size !== value.feeds.length) context.addIssue({ code: z.ZodIssueCode.custom, message: 'duplicate', path: ['feeds'] });
  if (value.enabled && !value.feeds.some(feed => feed.enabled)) context.addIssue({ code: z.ZodIssueCode.custom, message: 'empty', path: ['feeds'] });
});

export type YouTubeConfig = z.output<typeof youtubeConfigSchema>;
export type YouTubeFeed = YouTubeConfig['feeds'][number];

export function youtubePreview(template: string, lang: 'cs' | 'en'): string {
  const fallback = lang === 'cs' ? 'Nové video od {channel}: {title}\n{url}' : 'New video from {channel}: {title}\n{url}';
  const values: Record<string, string> = { title: lang === 'cs' ? 'První kroky s Pogxyz' : 'Getting started with Pogxyz', channel: 'Pogxyz', url: 'https://www.youtube.com/watch?v=VIDEO_ID' };
  return (template.trim() || fallback).replace(/\{(title|channel|url)\}/g, (_, token: string) => values[token]);
}
