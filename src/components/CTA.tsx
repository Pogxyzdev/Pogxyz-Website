import { Reveal } from './Reveal';
import { site } from '@/lib/site';
import type { Locale } from '@/lib/i18n';
import { PogCatPeek } from './PogCat';
import { IconRocket } from './icons';

export function CTA({ lang }: { lang: Locale }) {
  const cs = lang === 'cs';
  return <section className="landing-cta-section" aria-labelledby="landing-cta-title">
    <div className="container-page">
      <Reveal className="landing-final-cta">
        <div className="landing-cta-copy">
          <p className="section-kicker">{cs ? 'AŽ BUDEŠ PŘIPRAVENÝ' : 'WHENEVER YOU ARE READY'}</p>
          <h2 id="landing-cta-title">{cs ? 'Dej svému serveru parťáka, na kterého je spoleh.' : 'Give your server a dependable sidekick.'}</h2>
          <p>{cs ? 'Přidej Pogxyz na Discord a nastav ho tak, aby zapadl právě k vám.' : 'Add Pogxyz to Discord and set it up to fit your community.'}</p>
          <div className="landing-cta-actions">
            <a href={site.botInvite} target="_blank" rel="noopener noreferrer" className="btn-primary"><IconRocket width={18} height={18} aria-hidden />{cs ? 'Přidat Pogxyz' : 'Add Pogxyz'}<span aria-hidden="true">↗</span></a>
            <a href={site.dashboardPath} className="btn-ghost">{cs ? 'Otevřít dashboard' : 'Open dashboard'}<span aria-hidden="true">→</span></a>
          </div>
        </div>
        <div className="landing-cta-cat" aria-hidden="true"><PogCatPeek /></div>
      </Reveal>
    </div>
  </section>;
}
