// Centrální konfigurace odkazů a textů webu.
// Hodnoty se berou z proměnných prostředí, s rozumnými výchozími hodnotami.

export const site = {
  name: 'Pogxyz',
  tagline: 'Multifunkční Discord bot pro moderaci, tickety a maximální bezpečnost.',
  // Skládá se v next.config.mjs (NEXT_PUBLIC_BOT_INVITE, nebo z DISCORD_CLIENT_ID).
  botInvite: process.env.NEXT_PUBLIC_BOT_INVITE || 'https://discord.com/app',
  supportServer: process.env.NEXT_PUBLIC_SUPPORT_SERVER || '#',
  kofiUrl: process.env.NEXT_PUBLIC_KOFI_URL || 'https://ko-fi.com/pogxyz',
  dashboardPath: '/dashboard',
} as const;
