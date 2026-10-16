import { Entrance } from './Entrance';
import { IconShield, IconTicket, IconSliders, IconLock, IconZap, IconPalette, IconGift, IconChart, IconSparkles } from './icons';
import type { Locale } from '@/lib/i18n';

export function Features({ lang }: { lang: Locale }) {
  const cs = lang === 'cs';
  const items = cs ? [
    ['Moderace', 'Pořádek bez zbytečné práce.', 'Varování, timeouty, správa zpráv a ochrana serveru. Pravidla nastavíš podle své komunity.'],
    ['Tickety', 'Každý dotaz na správném místě.', 'Členové napíšou soukromě tvému týmu. Od převzetí po uzavření máš přehled o celém řešení.'],
    ['Správa serveru', 'Nastavení, ve kterém se vyznáš.', 'Role, uvítací zprávy a další funkce nastavíš na webu. Bez složitých příkazů a konfiguračních souborů.'],
    ['Giveawaye', 'Soutěže, které běží samy.', 'Urči podmínky účasti a čas ukončení. Pogxyz ohlídá vstupy a vyhlásí výherce.'],
    ['Ekonomika a odměny', 'Důvod vracet se každý den.', 'Odměny, vlastní měna, obchod s rolemi a minihry dávají členům další společný zážitek.'],
    ['Sezónní eventy', 'Příležitost rozproudit server.', 'Halloween, Vánoce i Velikonoce můžeš připravit dopředu a přizpůsobit své komunitě.'],
  ] : [
    ['Moderation', 'Keep things in order.', 'Warnings, timeouts, message management and server protection. Set the rules that fit your community.'],
    ['Tickets', 'Give every question a place.', 'Members can reach your team privately. Track each request from the first reply to the final resolution.'],
    ['Server settings', 'Simple to set up and manage.', 'Set roles, welcome messages and more on the web. No complicated commands or config files.'],
    ['Giveaways', 'Run a giveaway without the admin work.', 'Choose entry rules and an end time. Pogxyz handles entries and announces the winners.'],
    ['Economy & rewards', 'Give members a reason to return.', 'Daily rewards, your own currency, role shop and minigames bring people together.'],
    ['Seasonal events', 'Give the server something to celebrate.', 'Plan Halloween, Christmas and Easter activities ahead and make them your own.'],
  ];
  const icons = [IconShield, IconTicket, IconSliders, IconGift, IconChart, IconSparkles];

  return <section id="funkce" className="signature-features container-page" aria-labelledby="features-title">
    <div className="section-heading">
      <p className="section-kicker">{cs ? 'CO POGXYZ ŘEŠÍ ZA TEBE' : 'WHAT POGXYZ TAKES CARE OF'}</p>
      <h2 id="features-title">{cs ? 'Všechno pod jednou střechou.' : 'The tools your server needs.'}</h2>
      <p>{cs ? 'Od bezpečí po zábavu. Vybereš si, co tvůj server potřebuje.' : 'From safety to fun. Turn on what makes sense for your server.'}</p>
    </div>
    <div className="feature-columns">{items.map(([title, subtitle, description], i) => {
      const Icon = icons[i];
      return <Entrance key={title} className="feature-entrance" delay={i * 0.04}>
        <article>
          <div className="feature-icon"><Icon width={29} height={29} aria-hidden /></div>
          <span className="feature-index">0{i + 1}</span>
          <h3>{title}</h3>
          <p className="feature-subtitle">{subtitle}</p>
          <p>{description}</p>
          <a href="/dashboard" className="text-action">{cs ? 'Nastavit v dashboardu' : 'Set up in dashboard'}<span aria-hidden="true">↗</span></a>
        </article>
      </Entrance>;
    })}</div>
    <div className="utility-strip" aria-label={cs ? 'Další možnosti' : 'More capabilities'}>
      <span><IconLock width={18} height={18} />{cs ? 'Oprávnění podle rolí' : 'Role-based permissions'}</span>
      <span><IconZap width={18} height={18} />{cs ? 'Slash příkazy' : 'Slash commands'}</span>
      <span><IconPalette width={18} height={18} />{cs ? 'Vlastní embedy a menu' : 'Custom embeds & menus'}</span>
    </div>
  </section>;
}
