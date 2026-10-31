import Link from 'next/link';
import { SignInButton, SignOutButton } from './AuthButtons';
import { BotAvatar } from './BotAvatar';
import { LangSwitch } from './LangSwitch';
import { ThemeToggle } from './ThemeToggle';
import { IconShield, IconTicket, IconSparkles, IconLock, IconCheck, IconZap } from './icons';
import type { Locale } from '@/lib/i18n';

type Variant = 'dashboard' | 'staff';

const COPY = {
  cs: {
    dashboard: {
      kicker: 'Dashboard', title: 'Spravuj svůj server jako profík.', sub: 'Moderace, tickety, uvítání, eventy i statistiky — všechno nastavíš na jednom místě, bez příkazů.',
      card: 'Přihlas se a vyber server', cardSub: 'Uvidíš servery, které můžeš spravovat, a jedním klikem na ně pozveš Pogxyz.',
    },
    staff: {
      kicker: 'Velín týmu', title: 'Zóna jen pro posádku Pogxyz.', sub: 'Provoz bota, údržba, nábory a provozní deník. Přístup ověřujeme podle tvého Discord účtu.',
      card: 'Přihlášení pro staff', cardSub: 'Přihlas se přes Discord — ověříme, že patříš do staff týmu.',
    },
    features: [
      { icon: 'shield', text: 'Moderace a ochrana proti nájezdům' },
      { icon: 'ticket', text: 'Tickety, návrhy a uvítání členů' },
      { icon: 'sparkles', text: 'Eventy, leveling a statistiky' },
    ],
    btn: 'Pokračovat přes Discord', privacyTitle: 'Co Pogxyz uvidí',
    privacy: ['Tvé jméno a avatar', 'Seznam tvých serverů (kvůli oprávněním)'], never: 'Nikdy nedostane tvé heslo ani zprávy.',
    terms: 'Přihlášením souhlasíš s', termsLink: 'podmínkami', and: 'a', privacyLink: 'zásadami soukromí', back: 'Zpět na úvod',
    denied: 'Přístup zamítnut', deniedSub: 'Tvůj Discord účet není na seznamu staff týmu Pogxyz. Pokud je to omyl, ozvi se majiteli bota.', signout: 'Odhlásit se a zkusit jiný účet',
    servers: (n: number) => `Běží na ${n.toLocaleString('cs-CZ')} ${n === 1 ? 'serveru' : 'serverech'}`,
  },
  en: {
    dashboard: {
      kicker: 'Dashboard', title: 'Run your server like a pro.', sub: 'Moderation, tickets, welcomes, events and stats — set everything up in one place, no commands needed.',
      card: 'Sign in and pick a server', cardSub: 'See the servers you can manage and invite Pogxyz with a single click.',
    },
    staff: {
      kicker: 'Staff console', title: 'Crew members only.', sub: 'Bot operations, maintenance, applications and the operations journal. Access is checked against your Discord account.',
      card: 'Staff sign-in', cardSub: 'Sign in with Discord — we will verify you are on the staff team.',
    },
    features: [
      { icon: 'shield', text: 'Moderation and raid protection' },
      { icon: 'ticket', text: 'Tickets, suggestions and welcomes' },
      { icon: 'sparkles', text: 'Events, leveling and statistics' },
    ],
    btn: 'Continue with Discord', privacyTitle: 'What Pogxyz can see',
    privacy: ['Your name and avatar', 'Your server list (to check permissions)'], never: 'It never gets your password or messages.',
    terms: 'By signing in you agree to the', termsLink: 'terms', and: 'and', privacyLink: 'privacy policy', back: 'Back to home',
    denied: 'Access denied', deniedSub: 'Your Discord account is not on the Pogxyz staff list. If this is a mistake, contact the bot owner.', signout: 'Sign out and try another account',
    servers: (n: number) => `Running on ${n.toLocaleString('en-GB')} server${n === 1 ? '' : 's'}`,
  },
} as const;

const ICONS = { shield: IconShield, ticket: IconTicket, sparkles: IconSparkles };

export function DiscordLogin({ lang, botAvatar, variant = 'dashboard', callbackUrl, forbidden = false, serverCount }: {
  lang: Locale;
  botAvatar: string | null | undefined;
  variant?: Variant;
  callbackUrl?: string;
  forbidden?: boolean;
  serverCount?: number;
}) {
  const t = COPY[lang];
  const v = t[variant];
  return (
    <main className="login-screen" data-variant={variant}>
      <section className="login-brand">
        <div className="login-brand-glow" aria-hidden />
        <Link href="/" className="login-brand-mark"><BotAvatar src={botAvatar} size={40} className="rounded-xl" /><span>Pogxyz</span></Link>
        <div className="login-brand-copy">
          <p className="login-kicker">{v.kicker}</p>
          <h1>{v.title}</h1>
          <p>{v.sub}</p>
          <ul className="login-features">
            {t.features.map((f) => {
              const Icon = ICONS[f.icon as keyof typeof ICONS];
              return <li key={f.text}><span aria-hidden><Icon width={17} height={17} /></span>{f.text}</li>;
            })}
          </ul>
        </div>
        {typeof serverCount === 'number' && serverCount > 0 && (
          <p className="login-proof"><IconZap width={15} height={15} aria-hidden />{t.servers(serverCount)}</p>
        )}
      </section>

      <section className="login-panel">
        <div className="login-panel-top"><LangSwitch lang={lang} /><ThemeToggle /></div>
        <div className="login-card-pro">
          <div className="login-avatar"><BotAvatar src={botAvatar} size={72} className="rounded-full" /><span className="login-avatar-badge" aria-hidden><IconLock width={13} height={13} /></span></div>
          {forbidden ? (
            <>
              <h2>⛔ {t.denied}</h2>
              <p className="login-card-sub">{t.deniedSub}</p>
              <div className="login-signout"><SignOutButton label={t.signout} /></div>
            </>
          ) : (
            <>
              <h2>{v.card}</h2>
              <p className="login-card-sub">{v.cardSub}</p>
              <SignInButton className="login-discord-btn" label={t.btn} callbackUrl={callbackUrl} />
              <div className="login-privacy">
                <strong><IconLock width={14} height={14} aria-hidden />{t.privacyTitle}</strong>
                <ul>{t.privacy.map((p) => <li key={p}><IconCheck width={13} height={13} aria-hidden />{p}</li>)}</ul>
                <p>{t.never}</p>
              </div>
              <p className="login-terms">{t.terms} <Link href="/podminky">{t.termsLink}</Link> {t.and} <Link href="/soukromi">{t.privacyLink}</Link>.</p>
            </>
          )}
        </div>
        <Link href="/" className="login-back">← {t.back}</Link>
      </section>
    </main>
  );
}
