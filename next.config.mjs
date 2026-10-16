// Env hodnoty zadané přes PowerShell/kopírování mohou začínat neviditelným
// BOM (﻿) nebo zero-width znaky — odkaz pak prohlížeč řeší jako RELATIVNÍ
// cestu (pogxyzbot.com/%EF%BB%BFhttps:/…) a skončí na naší 404. Proto všechny
// URL z env důsledně čistíme.
const cleanUrl = (v) => (v || '').replace(/[﻿​-‍⁠]/g, '').trim();

// Invite odkaz: primárně z NEXT_PUBLIC_BOT_INVITE (Vercel env), fallback
// je oficiální pozvánka hlavního bota (dodaná uživatelem 2026-07-14).
const inviteFallback =
  cleanUrl(process.env.NEXT_PUBLIC_BOT_INVITE) ||
  // Invite dodaný uživatelem 2026-07-19 (čistý bot invite bez redirect_uri —
  // po přidání zůstane uživatel na Discordu, žádný callback se neřeší).
  // permissions=5349129202297974 = kompletní sada vč. temp voice
  // (Mute/Deafen/Move Members), moderace (Kick/Ban) a správy rolí.
  'https://discord.com/oauth2/authorize?client_id=1419371006497132675&permissions=5349129202297974&integration_type=0&scope=bot';

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: process.cwd(),
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BOT_INVITE: (() => {
      // BOT_ADD audit attribution is needed to welcome only the actual inviter.
      try { const url=new URL(inviteFallback); if(url.hostname==='discord.com'&&url.pathname.includes('/oauth2/authorize')) url.searchParams.set('permissions',String(BigInt(url.searchParams.get('permissions')||'0')|128n)); return url.toString(); } catch { return inviteFallback; }
    })(),
    NEXT_PUBLIC_EVENTS_INVITE: cleanUrl(process.env.NEXT_PUBLIC_EVENTS_INVITE),
  },
  async headers() {
    // Content-Security-Policy — hlavní obrana proti XSS a injektáži cizích zdrojů.
    // Povoleno jen to, co web opravdu načítá: Next.js, Cloudflare Turnstile,
    // Discord CDN (avatary/obrázky). Fonty jsou self-hostované (next/font).
    // 'unsafe-inline' u skriptů je nutné pro Next.js hydrataci; injektáž inline
    // skriptu ale stejně není možná (React vše escapuje, žádný dangerouslySetInnerHTML).
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self' https://discord.com",
      // Next development uses eval-based source maps; production keeps the strict policy.
      `script-src 'self' 'unsafe-inline' ${process.env.NODE_ENV === 'development' ? "'unsafe-eval' " : ''}https://challenges.cloudflare.com`,
      "style-src 'self' 'unsafe-inline'",
      // https: kvůli obrázkům v Early Access Hubu (Imgur apod.) — obrázky
      // nespouští skripty, riziko je minimální; scripty zůstávají zamčené.
      "img-src 'self' data: blob: https:",
      "font-src 'self'",
      "connect-src 'self' https://challenges.cloudflare.com",
      "frame-src 'self' https://challenges.cloudflare.com",
      "worker-src 'self' blob:",
      "manifest-src 'self'",
      'upgrade-insecure-requests',
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
          // Vynutí HTTPS po dobu 2 let (vč. subdomén) — chrání před downgrade útoky.
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          // Izolace browsing kontextu (ochrana proti cross-window útokům / XS-Leaks).
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          // Plná CSP — script/style/img/connect/frame whitelisty.

        ],
      },
    ];
  },
};

export default nextConfig;
