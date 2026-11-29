import { Entrance } from './Entrance';
import { BotAvatar } from './BotAvatar';
import { site } from '@/lib/site';
import type { Locale } from '@/lib/i18n';
import { IconShield, IconTicket, IconSliders } from './icons';

function DiscordMark() {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.7 5a18 18 0 0 0-4.4-1.4l-.5 1a16 16 0 0 0-5.6 0l-.5-1A18 18 0 0 0 4.3 5C1.5 9.2.8 13.3 1.2 17.3a18 18 0 0 0 5.4 2.8l1.1-1.8-1.7-.8.4-.3a15 15 0 0 0 11.2 0l.4.3-1.7.8 1.1 1.8a18 18 0 0 0 5.4-2.8C23.3 12.6 22 8.5 19.7 5ZM8.5 14.9c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm7 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>;
}

export function Hero({ lang, botAvatar }: { lang: Locale; botAvatar: string | null }) {
  const cs = lang === 'cs';
  return <section className="signature-hero" aria-labelledby="landing-hero-title">
    <div className="container-page signature-grid">
      <Entrance className="signature-copy">
        <p className="section-kicker"><span />POGXYZ <span className="kicker-divider">/</span> {cs ? 'BOT PRO TVŮJ DISCORD' : 'YOUR DISCORD BOT'}</p>
        <h1 id="landing-hero-title">
          {cs ? 'Spravuj Discord' : 'Manage your Discord'}{' '}
          <em>{cs ? 'z jednoho místa.' : 'in one place.'}</em>
        </h1>
        <p className="signature-description hero-editorial-description">{cs
          ? 'Nastav pravidla moderace, vyřiď tickety a přivítej nové členy. Všechno najdeš v přehledném dashboardu.'
          : 'Set moderation rules, answer tickets and welcome new members. Manage it all from one dashboard.'}</p>
        <div className="signature-actions">
          <a className="btn-primary landing-primary-action" href={site.botInvite} target="_blank" rel="noopener noreferrer"><DiscordMark />{cs ? 'Přidat na Discord' : 'Add to Discord'}<span aria-hidden="true">↗</span></a>
          <a className="text-action" href="#funkce">{cs ? 'Prozkoumat funkce' : 'Explore features'}<span aria-hidden="true">→</span></a>
        </div>
        <div className="signature-meta" aria-label={cs ? 'Hlavní výhody' : 'Key benefits'}>
          <span>{cs ? 'Zdarma na začátek' : 'Free to get started'}</span>
          <span>{cs ? 'Česky i anglicky' : 'Czech & English'}</span>
          <span>{cs ? 'Nastavení na webu' : 'Web dashboard'}</span>
        </div>
      </Entrance>
      <Entrance className="signature-visual" delay={0.12}>
        <div className="winter-profile">
          <BotAvatar src={botAvatar} size={512} priority className="winter-profile-image"
            alt={cs ? 'Profilový obrázek bota Pogxyz' : 'Pogxyz bot profile picture'} />
        </div>
        <div className="portrait-modules" aria-label={cs ? 'Hlavní funkce' : 'Main features'}>
          <span><IconShield width={20} height={20} />{cs ? 'Moderace' : 'Moderation'}</span>
          <span><IconTicket width={20} height={20} />{cs ? 'Tickety' : 'Tickets'}</span>
          <span><IconSliders width={20} height={20} />{cs ? 'Nastavení' : 'Settings'}</span>
        </div>

      </Entrance>
    </div>
  </section>;
}
