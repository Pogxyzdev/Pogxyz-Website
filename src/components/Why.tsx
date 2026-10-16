import { Reveal } from './Reveal';
import type { Locale } from '@/lib/i18n';
import { IconCheck, IconShield, IconTicket, IconUserPlus } from './icons';

export function Why({ lang }: { lang: Locale }) {
  const cs = lang === 'cs';
  const steps = cs ? [
    ['Přidej bota', 'Pogxyz pozveš na server přes Discord.'],
    ['Nastav si ho po svém', 'Na jednom místě vybereš kanály, role i funkce.'],
    ['Věnuj se lidem', 'Rutinu převezme bot. Ty máš víc času na komunitu.'],
  ] : [
    ['Invite the bot', 'Add Pogxyz to your server through Discord.'],
    ['Make it yours', 'Choose channels, roles and features in one place.'],
    ['Focus on your members', 'Let the bot handle the routine work.'],
  ];
  return <section id="proc" className="landing-how" aria-labelledby="landing-how-title">
    <div className="container-page landing-how-grid">
      <Reveal className="landing-how-copy">
        <p className="section-kicker">{cs ? 'JAK TO FUNGUJE' : 'HOW IT WORKS'}</p>
        <h2 id="landing-how-title">{cs ? 'Nastavení bez hledání návodu.' : 'Set it up without a manual.'}</h2>
        <p className="landing-how-intro">{cs
          ? 'Nemusíš skládat několik botů dohromady ani si pamatovat desítky příkazů. To důležité nastavíš přehledně na webu.'
          : 'No need to piece several bots together or memorize dozens of commands. Set up the essentials in a dashboard that makes sense.'}</p>
        <ol className="landing-steps">{steps.map(([title, description], i) => <li key={title}>
          <span className="landing-step-number">0{i + 1}</span><div><h3>{title}</h3><p>{description}</p></div>
        </li>)}</ol>
      </Reveal>
      <Reveal className="landing-dashboard-preview" delay={0.12}>
        <div className="landing-preview-top"><span className="preview-status" />Pogxyz <span className="preview-separator">/</span> {cs ? 'nastavení serveru' : 'server settings'}<span className="preview-tag">DEMO</span></div>
        <div className="landing-preview-body">
          <p className="landing-preview-caption">{cs ? 'TVŮJ SERVER' : 'YOUR SERVER'}</p>
          <h3>{cs ? 'Komunita má svůj řád.' : 'Your community, your way.'}</h3>
          <p>{cs ? 'Vybrané nástroje máš vždy po ruce.' : 'Keep the tools you use within reach.'}</p>
          <div className="landing-preview-row"><span><IconShield width={20} height={20} aria-hidden />{cs ? 'Moderace' : 'Moderation'}</span><span className="preview-state"><IconCheck width={15} height={15} aria-hidden />{cs ? 'Připraveno' : 'Ready'}</span></div>
          <div className="landing-preview-row"><span><IconTicket width={20} height={20} aria-hidden />{cs ? 'Tickety' : 'Tickets'}</span><span className="preview-state"><IconCheck width={15} height={15} aria-hidden />{cs ? 'Připraveno' : 'Ready'}</span></div>
          <div className="landing-preview-row"><span><IconUserPlus width={20} height={20} aria-hidden />{cs ? 'Uvítání členů' : 'Member welcome'}</span><span className="preview-state"><IconCheck width={15} height={15} aria-hidden />{cs ? 'Připraveno' : 'Ready'}</span></div>
        </div>
        <div className="landing-preview-bottom"><span>{cs ? 'Náhled ovládání' : 'Interface preview'}</span><a href="/dashboard">{cs ? 'Otevřít dashboard' : 'Open dashboard'} <span aria-hidden="true">↗</span></a></div>
      </Reveal>
    </div>
  </section>;
}
