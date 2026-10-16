import type { Metadata } from 'next';
import { LegalPage, LegalSection, LegalItem } from '@/components/LegalPage';
import { getLocale } from '@/lib/i18n-server';

export async function generateMetadata():Promise<Metadata>{return {title:(await getLocale())==='en'?"Terms of Service — Pogxyz":"Podmínky služby — Pogxyz"};}
export const dynamic = 'force-dynamic';

const SUPPORT_INVITE = 'https://discord.gg/x8Kpzwaxzs';

export default async function TermsPage() {
  const lang = await getLocale();

  if (lang === 'en') {
    return (
      <LegalPage
        title="📜 Terms of Service"
        updated="12 July 2026"
        intro="These terms apply to the Pogxyz Discord bot and the pogxyzbot.com website (together, the “service”)."
      >
        <LegalSection icon="🤝" tone={0} title="Using the service">
          <p>
            By using the PogXyz bots you confirm that you have read and agree to these terms, and you commit to using the
            bots responsibly. You also agree to comply with the official{' '}
            <a href="https://discord.com/terms" target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">Discord Terms of Service</a>{' '}
            and{' '}
            <a href="https://discord.com/guidelines" target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">Discord Community Guidelines</a>.
            In line with Discord&apos;s rules, the service is intended for users aged 13 and over.
          </p>
        </LegalSection>

        <LegalSection icon="🚫" tone={5} title="The bots must not be used to">
          <ul className="space-y-1.5">
            <LegalItem icon="📢">spread spam, malware or other harmful content,</LegalItem>
            <LegalItem icon="💢">harass, bully or discriminate against other users,</LegalItem>
            <LegalItem icon="🧨">attempt to compromise the integrity of the bots or their hosting,</LegalItem>
            <LegalItem icon="🕳️">bypass rate limits or exploit bugs — found a bug? Please report it on the support server instead.</LegalItem>
          </ul>
        </LegalSection>

        <LegalSection icon="🎉" tone={3} title="Giveaways and virtual economy">
          <ul className="space-y-1.5">
            <LegalItem icon="🪙">The Pogxyz currency is <strong className="text-white">purely virtual</strong> — it has no monetary value and cannot be exchanged for real money.</LegalItem>
            <LegalItem icon="🎁">Giveaways are organised by server administrators, who are solely responsible for delivering the prizes. We only provide the technology.</LegalItem>
            <LegalItem icon="🎰">Casino games (/gamble) are played exclusively with the virtual currency. The service is not gambling within the meaning of the law.</LegalItem>
            <LegalItem icon="⚖️">Manipulating giveaways or the economy (multi-accounts, exploiting bugs) may lead to a reset or a ban.</LegalItem>
          </ul>
        </LegalSection>

        <LegalSection icon="☕" tone={2} title="Subscriptions and supporting the project">
          <p>
            Voluntary contributions and subscriptions are processed by Ko-fi and governed by its terms. Contributions fund
            hosting and development and are non-refundable unless required by law.
          </p>
        </LegalSection>

        <LegalSection icon="🛠️" tone={1} title="Availability and warranty">
          <ul className="space-y-1.5">
            <LegalItem icon="⚡">The bots are designed to be available 24/7.</LegalItem>
            <LegalItem icon="📅">Planned maintenance will be announced in advance.</LegalItem>
            <LegalItem icon="🌩️">We cannot guarantee 100% availability due to technical issues beyond our control.</LegalItem>
            <LegalItem icon="🐛">Users are asked to report bugs and issues — it helps everyone.</LegalItem>
            <LegalItem icon="🚑">In case of an outage we do our best to restore the service as quickly as possible.</LegalItem>
          </ul>
          <p>
            The owners of the bots are not liable for damage caused by incorrect deployment or configuration. Technical
            support is provided on a voluntary basis via{' '}
            <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">our support Discord</a>.
          </p>
        </LegalSection>

        <LegalSection icon="⛔" tone={5} title="Termination of access">
          <p>
            The developer reserves the right to restrict or permanently block access to the bots for individual users or
            entire servers in case of a violation of these terms or abuse of the bots.
          </p>
        </LegalSection>

        <LegalSection icon="📝" tone={0} title="Changes to the terms">
          <p>
            We reserve the right to amend these terms. The current version is always available on this page (see the date
            above) and significant changes will be announced on the support server.
          </p>
        </LegalSection>

        <LegalSection icon="📬" tone={4} title="Contact">
          <p>
            Questions about these terms? Reach us on{' '}
            <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">the support Discord server</a>. These terms are governed by the laws of the Czech Republic.
          </p>
        </LegalSection>
      </LegalPage>
    );
  }

  return (
    <LegalPage
      title="📜 Podmínky služby"
      updated="12. 7. 2026"
      intro={'Tyto podmínky platí pro Discord bota Pogxyz a web pogxyzbot.com (společně „služba“).'}
    >
      <LegalSection icon="🤝" tone={0} title="Použití služby">
        <p>
          Používáním PogXyz botů potvrzuješ, že sis tyto podmínky přečetl/a a souhlasíš s nimi, a zavazuješ se
          používat boty zodpovědně. Zároveň se zavazuješ dodržovat oficiální{' '}
          <a href="https://discord.com/terms" target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">Discord Terms of Service</a>{' '}
          a{' '}
          <a href="https://discord.com/guidelines" target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">Discord Community Guidelines</a>.
          V souladu s pravidly Discordu je služba určena uživatelům od 13 let.
        </p>
      </LegalSection>

      <LegalSection icon="🚫" tone={5} title="Bot nesmí být používán k">
        <ul className="space-y-1.5">
          <LegalItem icon="📢">šíření spamu, malwaru nebo jiného škodlivého obsahu,</LegalItem>
          <LegalItem icon="💢">obtěžování, šikaně nebo diskriminaci ostatních uživatelů,</LegalItem>
          <LegalItem icon="🧨">pokusům o narušení integrity botů nebo jejich hostingu,</LegalItem>
          <LegalItem icon="🕳️">obcházení limitů (rate-limiting) nebo zneužívání chyb (exploitů) — když chybu najdeš, nahlas ji prosím na support serveru.</LegalItem>
        </ul>
      </LegalSection>

      <LegalSection icon="🎉" tone={3} title="Giveawaye a virtuální ekonomika">
        <ul className="space-y-1.5">
          <LegalItem icon="🪙">Měna v botovi Pogxyz je <strong className="text-white">čistě virtuální</strong> — nemá žádnou peněžní hodnotu a nelze ji směnit za skutečné peníze.</LegalItem>
          <LegalItem icon="🎁">Giveawaye pořádají správci serverů, kteří výhradně odpovídají za předání výher. My dodáváme jen technologii.</LegalItem>
          <LegalItem icon="🎰">Kasinové hry (/gamble) se hrají výhradně o virtuální měnu. Služba není hazardní hrou ve smyslu zákona.</LegalItem>
          <LegalItem icon="⚖️">Manipulace s giveawayemi nebo ekonomikou (multi-účty, zneužívání chyb) může vést k resetu nebo zablokování.</LegalItem>
        </ul>
      </LegalSection>

      <LegalSection icon="☕" tone={2} title="Předplatné a podpora projektu">
        <p>
          Dobrovolné příspěvky a předplatné probíhají přes platformu Ko-fi a řídí se jejími podmínkami. Příspěvky
          slouží na provoz a rozvoj botů a nejsou vratné, pokud zákon nestanoví jinak.
        </p>
      </LegalSection>

      <LegalSection icon="🛠️" tone={1} title="Dostupnost a záruka">
        <ul className="space-y-1.5">
          <LegalItem icon="⚡">Boti jsou navrženi tak, aby byli dostupní 24/7.</LegalItem>
          <LegalItem icon="📅">Plánované údržby budou oznámeny předem.</LegalItem>
          <LegalItem icon="🌩️">Nemůžeme zaručit 100% dostupnost kvůli technickým problémům mimo naši kontrolu.</LegalItem>
          <LegalItem icon="🐛">Uživatele prosíme o hlášení chyb a problémů — pomáhá to všem.</LegalItem>
          <LegalItem icon="🚑">V případě výpadku se snažíme o co nejrychlejší obnovení služby.</LegalItem>
        </ul>
        <p>
          Vlastníci botů nenesou odpovědnost za škody způsobené nesprávným nasazením nebo konfigurací. Technická
          podpora je poskytována na dobrovolné bázi prostřednictvím{' '}
          <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">našeho support Discordu</a>.
        </p>
      </LegalSection>

      <LegalSection icon="⛔" tone={5} title="Ukončení přístupu">
        <p>
          Vývojář si vyhrazuje právo omezit nebo trvale zablokovat přístup k botům jednotlivým uživatelům nebo celým
          serverům, pokud dojde k porušení těchto podmínek nebo zneužití botů.
        </p>
      </LegalSection>

      <LegalSection icon="📝" tone={0} title="Změny podmínek">
        <p>
          Vyhrazujeme si právo tyto podmínky upravovat. Aktuální znění najdeš vždy na této stránce (viz datum nahoře)
          a důležité změny oznámíme na support serveru.
        </p>
      </LegalSection>

      <LegalSection icon="📬" tone={4} title="Kontakt">
        <p>
          Máš k podmínkám dotaz? Napiš nám na{' '}
          <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">support Discord serveru</a>. Tyto podmínky se řídí právním řádem České republiky.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
