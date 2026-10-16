import Image from 'next/image';
import Script from 'next/script';
import { site } from '@/lib/site';
import { getBotInfo } from '@/lib/discord';
import { DICT } from '@/lib/i18n';
import { getLocale } from '@/lib/i18n-server';
import { IconRocket, IconCoffee, IconShield } from './icons';

export async function Footer() {
  const [bot, lang] = await Promise.all([getBotInfo().catch(() => null), getLocale()]);
  const t = DICT[lang];
  const productLinks = [
    [t.nav.funkce, '/#funkce'], [t.nav.prikazy, '/#prikazy'], [t.nav.premium, '/#premium'],
    [t.nav.early, '/early-access'], [t.nav.lounge, '/lounge'], [t.nav.dashboard, site.dashboardPath],
  ];
  const otherLinks = [
    [t.nav.nabory, '/application'], [t.nav.podpora, '/podpora'], ['Ko-fi', site.kofiUrl],
    [t.nav.podminky, '/podminky'], [t.nav.soukromi, '/soukromi'], ['Staff', '/staff'],
  ];
  const renderLink = ([label, url]: string[]) => <a key={url} href={url} className={url === '/early-access' ? 'early-gold-link' : undefined} {...(url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
    {url === '/early-access' ? <IconRocket width={15} height={15} aria-hidden /> : label === 'Ko-fi' ? <IconCoffee width={15} height={15} aria-hidden /> : label === 'Staff' ? <IconShield width={15} height={15} aria-hidden /> : null}{label}
  </a>;
  return <footer className="compact-footer"><div className="container-page compact-footer-inner">
    <div className="compact-footer-identity"><a href="/" className="compact-footer-brand">{bot?.avatar ? <Image src={bot.avatar} alt="" width={34} height={34} className="rounded-lg" unoptimized /> : null}<span>{bot?.username ?? 'Pogxyz'}</span></a><p>{lang === 'cs' ? 'Tvůj parťák pro lepší Discord.' : 'Your sidekick for a better Discord.'}</p></div>
    <nav aria-label={lang === 'cs' ? 'Odkazy v patičce' : 'Footer links'}><div className="compact-footer-link-group">{productLinks.map(renderLink)}</div><div className="compact-footer-link-group">{otherLinks.map(renderLink)}</div></nav>
    <div className="compact-footer-trustpilot" aria-label="Trustpilot">
      <Script
        id="trustpilot-widget-bootstrap"
        src="https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js"
        strategy="afterInteractive"
      />
      <div
        className="trustpilot-widget"
        data-locale="en-US"
        data-template-id="56278e9abfbbba0bdcd568bc"
        data-businessunit-id="6ac53cb2b57af4603cf9db55"
        data-style-height="52px"
        data-style-width="100%"
        data-token="c8378014-2d94-4534-a385-ddd4f718de91"
      >
        <a href="https://www.trustpilot.com/review/pogxyzbot.com" target="_blank" rel="noopener noreferrer">Trustpilot</a>
      </div>
    </div>
    <p className="compact-footer-copyright">© {new Date().getFullYear()} Pogxyz. {t.footer.madeWith}</p>
  </div></footer>;
}
