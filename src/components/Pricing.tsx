'use client';

import { Reveal } from './Reveal';
import { site } from '@/lib/site';
import { DICT, type Locale } from '@/lib/i18n';
import { IconCheck, IconShield, IconCrown, IconCoffee } from './icons';

export function Pricing({ lang }: { lang: Locale }) {
  const t = DICT[lang].pricing;
  const cs = lang === 'cs';
  const icons = [IconShield, IconCoffee, IconCrown];
  const clean = (value: string) => value.replace(/^[^\p{L}\p{N}]+/u, '');
  return <section id="premium" className="support-plans container-page" aria-labelledby="plans-title">
    <Reveal className="plans-heading">
      <div><p className="section-kicker">{cs ? 'PODPOŘ VÝVOJ' : 'SUPPORT THE PROJECT'}</p><h2 id="plans-title">{cs ? 'Začni zdarma. Podpoř, co má smysl.' : 'Start free. Support what matters.'}</h2></div>
      <p>{cs ? 'Pogxyz můžeš používat zdarma. Pokud chceš podpořit jeho další vývoj, vyber si členství na Ko-fi.' : 'Use Pogxyz for free. If you would like to support its development, choose a membership on Ko-fi.'}</p>
    </Reveal>
    <div className="plans-grid">{t.tiers.map((tier, i) => {
      const Icon = icons[i];
      return <Reveal key={tier.name} delay={i * 0.06}>
        <article className={'plan-card ' + (tier.highlight ? 'plan-featured' : '')}>
          <div className="plan-top"><span className="plan-icon"><Icon width={23} height={23} aria-hidden /></span><span>{tier.highlight ? (cs ? 'PRO ČLENY KOMUNITY' : 'FOR COMMUNITY MEMBERS') : i === 0 ? (cs ? 'PRO KAŽDÝ SERVER' : 'FOR EVERY SERVER') : (cs ? 'PRO PODPOROVATELE' : 'FOR SUPPORTERS')}</span></div>
          <h3>{tier.name}</h3>
          <p className="plan-desc">{tier.desc}</p>
          <div className="plan-price">{tier.price}<span>/ {tier.period}</span></div>
          <a href={tier.kofi ? site.kofiUrl : site.botInvite} target="_blank" rel="noopener noreferrer" className={tier.highlight ? 'btn-primary' : 'btn-ghost'}>{clean(tier.cta)} <span aria-hidden="true">↗</span></a>
          <ul>{tier.features.map(feature => <li key={feature}><IconCheck width={17} height={17} aria-hidden /><span>{clean(feature)}</span></li>)}</ul>
        </article>
      </Reveal>;
    })}</div>
    <p className="plans-note">{t.note}</p>
  </section>;
}
