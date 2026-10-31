import type { GuildConfig } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { IconCheck, IconArrowLeft } from '@/components/icons';

type Step = { id: string; panel: string; done: boolean; cs: [string, string]; en: [string, string] };

/** Průvodce nastavením: kolik důležitých kroků je hotových a kam pokračovat. */
export function SetupProgress({ config, lang }: { config: GuildConfig | null; lang: Locale }) {
  const steps: Step[] = [
    { id: 'lang', panel: 'nastaveni', done: !!config?.botLang, cs: ['Jazyk bota', 'Čeština nebo angličtina pro celý server.'], en: ['Bot language', 'Czech or English for the whole server.'] },
    { id: 'modlog', panel: 'nastaveni', done: !!config?.modLogChannelId, cs: ['Moderační log', 'Kanál, kam se zapisují zásahy týmu.'], en: ['Moderation log', 'Where team actions are recorded.'] },
    { id: 'welcome', panel: 'uvitani', done: !!config?.welcomeChannelId, cs: ['Uvítání nových členů', 'Uvítací zpráva, případně s obrázkem.'], en: ['Welcome new members', 'A welcome message, optionally with an image.'] },
    { id: 'automod', panel: 'automod', done: !!config?.automod?.enabled, cs: ['Automod', 'Ochrana chatu před spamem a urážkami.'], en: ['Automod', 'Protect the chat from spam and abuse.'] },
    { id: 'verify', panel: 'overeni', done: !!config?.verification?.enabled, cs: ['Ověřování', 'Bezpečný první krok pro nováčky.'], en: ['Verification', 'A safe first step for newcomers.'] },
    { id: 'tickets', panel: 'tickety', done: !!(config?.tickets?.panels?.length || config?.ticketsEnabled), cs: ['Tickety', 'Soukromá podpora pro členy.'], en: ['Tickets', 'Private support for members.'] },
    { id: 'suggestions', panel: 'navrhy', done: !!config?.suggestions?.enabled, cs: ['Návrhy', 'Nápady komunity s hlasováním.'], en: ['Suggestions', 'Community ideas with voting.'] },
    { id: 'leveling', panel: 'leveling', done: !!config?.leveling?.enabled, cs: ['Úrovně', 'Odměny za aktivitu v chatu.'], en: ['Leveling', 'Reward chat activity.'] },
  ];
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);
  const next = steps.find((s) => !s.done);
  const cs = lang === 'cs';
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <section className="pog-section setup-progress">
      <div className="setup-progress-head">
        <div className="setup-ring" role="img" aria-label={cs ? `Hotovo ${pct} %` : `${pct}% complete`}>
          <svg viewBox="0 0 80 80" aria-hidden>
            <circle cx="40" cy="40" r={r} className="setup-ring-track" />
            <circle cx="40" cy="40" r={r} className="setup-ring-value" strokeDasharray={c} strokeDashoffset={c * (1 - done / steps.length)} />
          </svg>
          <strong>{pct}<small>%</small></strong>
        </div>
        <div className="min-w-0">
          <h2>{pct === 100 ? (cs ? 'Server je skvěle nastavený 🎉' : 'Your server is fully set up 🎉') : (cs ? 'Dokonči nastavení serveru' : 'Finish setting up your server')}</h2>
          <p>{cs ? `${done} z ${steps.length} doporučených kroků je hotových.` : `${done} of ${steps.length} recommended steps done.`}{next && (cs ? ` Další na řadě: ${next.cs[0]}.` : ` Up next: ${next.en[0]}.`)}</p>
          {next && <a href={`#${next.panel}`} className="btn-primary btn-sm setup-next">{cs ? 'Pokračovat' : 'Continue'}<IconArrowLeft width={14} height={14} className="rotate-180" /></a>}
        </div>
      </div>
      <ol className="setup-steps">
        {steps.map((s) => (
          <li key={s.id} data-done={s.done}>
            <a href={`#${s.panel}`}>
              <span className="setup-check" aria-hidden>{s.done ? <IconCheck width={12} height={12} /> : null}</span>
              <span className="min-w-0"><strong>{(cs ? s.cs : s.en)[0]}</strong><small>{(cs ? s.cs : s.en)[1]}</small></span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
