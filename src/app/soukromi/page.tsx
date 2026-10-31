import type { Metadata } from 'next';
import { LegalPage, LegalSection, LegalItem } from '@/components/LegalPage';
import { getLocale } from '@/lib/i18n-server';

export async function generateMetadata():Promise<Metadata>{return {title:(await getLocale())==='en'?"Privacy Policy — Pogxyz":"Soukromí — Pogxyz"};}
export const dynamic = 'force-dynamic';

const SUPPORT_INVITE = 'https://discord.gg/x8Kpzwaxzs';

export default async function PrivacyPage() {
  const lang = await getLocale();

  if (lang === 'en') {
    return (
      <LegalPage
        title="🔒 Privacy Policy & GDPR"
        updated="31 October 2026"
        intro="This policy covers the Pogxyz bot, including its event and economy features and the pogxyzbot.com website. We collect only what the features genuinely need — nothing more."
      >
        <LegalSection icon="🛡️" tone={0} title="Who is the data controller">
          <p>
            The controller is the operator of the PogXyz project (an individual, Czech Republic). The fastest way to reach
            us about privacy is{' '}
            <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">our support Discord server</a>.
          </p>
        </LegalSection>

        <LegalSection icon="🤖" tone={1} title="What the PogXyz bot stores">
          <ul className="space-y-1.5">
            <LegalItem icon="🏠">server ID, name and icon; settings chosen by admins (channels, roles, texts, prefix),</LegalItem>
            <LegalItem icon="⚠️">warnings and moderation actions (user ID, moderator ID, reason, time — capped per server),</LegalItem>
            <LegalItem icon="🎫">ticket records (channel ID, opener ID, form answers, status); ticket transcripts are saved as a file to the log channel chosen by admins on Discord — not in our database,</LegalItem>
            <LegalItem icon="📈">leveling data (user ID + XP) and aggregate statistics (daily counts of messages, joins/leaves, member totals — never message content),</LegalItem>
            <LegalItem icon="🎛️">role-menu and info-panel mappings (message and role IDs).</LegalItem>
          </ul>
        </LegalSection>

        <LegalSection icon="🎉" tone={3} title="What the event and economy features store">
          <ul className="space-y-1.5">
            <LegalItem icon="🎁">giveaways (prize, host ID, entrant user IDs, winner IDs) and giveaway templates,</LegalItem>
            <LegalItem icon="🪙">economy accounts (user ID, virtual balances, cooldown timestamps, daily streak, purchased items),</LegalItem>
            <LegalItem icon="🛍️">shop items configured by admins,</LegalItem>
            <LegalItem icon="🧾">operational status and error logs (technical messages without personal data).</LegalItem>
          </ul>
        </LegalSection>

        <LegalSection icon="🛡️" tone={5} title="Pogxyz Shield — AI moderation (only if a server enables it)">
          <p>
            Shield is optional. Only a server admin can enable it, and only after explicitly confirming they understand the
            processing described below. On servers where it is off, none of this happens.
          </p>
          <ul className="space-y-1.5">
            <LegalItem icon="⚙️">Every message is first checked by our local engine inside the bot — nothing is sent anywhere or stored.</LegalItem>
            <LegalItem icon="🤖">Only <strong className="text-white">suspicious</strong> messages, together with a few (max. 6) earlier messages from the channel, are sent for assessment to Anthropic’s Claude AI. Names and Discord IDs are removed first — authors are replaced with codes (U1, U2…) and links are shortened.</LegalItem>
            <LegalItem icon="🗂️">When Shield acts, we store a case record: user and channel ID, category, severity, reasoning, the action taken and a <strong className="text-white">short excerpt of the message (max. 300 characters)</strong>. It is deleted automatically after 7, 14 or 30 days (per server setting); admins can delete it earlier at any time.</LegalItem>
            <LegalItem icon="📊">Aggregate statistics (only case counts per category) are kept for 35 days. When a case is marked as a false positive we keep only a fingerprint (hash) of the message, not its text.</LegalItem>
            <LegalItem icon="⚖️">Shield makes automated decisions with limited impact — hiding a message or a temporary timeout. <strong className="text-white">It never bans.</strong> The server team sees every action and you have the right to human review via the “Appeal” button in the DM (Art. 22(3) GDPR).</LegalItem>
            <LegalItem icon="💛">If a message suggests you are not okay, Shield does not punish you — it sends you crisis-line resources and quietly lets the server team know.</LegalItem>
          </ul>
          <p>
            The legal basis is the legitimate interest in community safety and protecting its members (Art. 6(1)(f) GDPR).
            Under Anthropic’s commercial terms, API data is not used to train AI models by default. Use{' '}
            <code>/shield info</code> at any time to check whether Shield is enabled on a server.
          </p>
        </LegalSection>

        <LegalSection icon="🌐" tone={4} title="What the website processes">
          <p>
            When you sign in via Discord OAuth2 the website receives your Discord ID, username, avatar and server list —
            solely to display the dashboard and verify permissions. This data lives in an encrypted session cookie (JWT)
            and is <strong className="text-white">not stored in our database</strong>. The site also uses Cloudflare
            Turnstile for bot protection.
          </p>
        </LegalSection>

        <LegalSection icon="📋" tone={2} title="Staff applications (/application)">
          <p>If you submit a staff application on the /application page, we additionally store:</p>
          <ul className="space-y-1.5">
            <LegalItem icon="👤">your Discord ID, username and avatar (so the team knows who applied),</LegalItem>
            <LegalItem icon="✍️">your answers to the application questions — the only personal question is <strong className="text-white">a confirmation that you are 16 or older</strong>; the rest covers previous experience, names of servers you have worked on, and role-specific questions,</LegalItem>
            <LegalItem icon="⚖️">the decision (approved/rejected), when it was made and the ID of the staff member who decided.</LegalItem>
          </ul>
          <p>
            Applications are visible only to the bot&apos;s staff team. Decided applications are deleted regularly by senior
            staff, and you can request deletion of your application at any time on the support server.
          </p>
        </LegalSection>

        <LegalSection icon="🚫" tone={5} title="What we do NOT store">
          <ul className="space-y-1.5">
            <LegalItem icon="💬">the content of regular messages (we only count them in aggregate; prefix commands are processed in memory) — the only exception is a short excerpt of a message flagged by Pogxyz Shield (see above),</LegalItem>
            <LegalItem icon="🔑">passwords (login is handled entirely by Discord),</LegalItem>
            <LegalItem icon="💳">payment details (payments are processed by Ko-fi),</LegalItem>
            <LegalItem icon="📍">IP addresses, device fingerprints or location data in our database.</LegalItem>
          </ul>
        </LegalSection>

        <LegalSection icon="🗄️" tone={2} title="Where data lives and for how long">
          <p>
            Data is stored in an Upstash Redis database and with our hosting partners (PebbleHost — bots, Vercel — website).
            Access is protected by secrets known only to the operator. Retention:
          </p>
          <ul className="space-y-1.5">
            <LegalItem icon="⏳">giveaway entries are deleted automatically 14 days after the giveaway ends,</LegalItem>
            <LegalItem icon="⏳">statistics are kept for 31 days, moderation logs and error logs are capped,</LegalItem>
            <LegalItem icon="⏳">Pogxyz Shield cases are deleted automatically after 7–30 days (per server setting), their aggregate counts after 35 days,</LegalItem>
            <LegalItem icon="⏳">when a bot is removed from a server, all of that server&apos;s data is <strong className="text-white">deleted automatically and irreversibly within 7 days</strong> (a grace period in case of an accidental kick); you can request immediate deletion on the support server.</LegalItem>
          </ul>
        </LegalSection>

        <LegalSection icon="🍪" tone={0} title="Cookies">
          <p>
            The website uses only technical cookies: the sign-in session, your language choice and Cloudflare Turnstile
            verification. No tracking or advertising cookies, no analytics profiling.
          </p>
        </LegalSection>

        <LegalSection icon="🤝" tone={1} title="Processors and third parties">
          <p>We never sell data. Data is processed by these services solely to run the project:</p>
          <ul className="space-y-1.5">
            <LegalItem icon="💬">Discord (platform), 🗄️ Upstash (database), ▲ Vercel (website hosting),</LegalItem>
            <LegalItem icon="🖥️">PebbleHost (bot hosting), ☁️ Cloudflare (Turnstile), ☕ Ko-fi (payments),</LegalItem>
            <LegalItem icon="🧠">Anthropic (Claude AI) — only for Pogxyz Shield on servers that enabled it, and only pseudonymised text of suspicious messages.</LegalItem>
          </ul>
          <p>
            Some providers operate outside the EU (USA). Transfers rely on the EU Standard Contractual Clauses (SCC) or an
            adequacy decision (EU–US Data Privacy Framework).
          </p>
        </LegalSection>

        <LegalSection icon="⚖️" tone={3} title="GDPR — legal basis and your rights">
          <p>
            We process data under Art. 6(1)(b) GDPR (providing the service you requested by adding the bot or signing in)
            and Art. 6(1)(f) (legitimate interest in security, abuse prevention and operational logs). Under GDPR you have
            the right to:
          </p>
          <ul className="space-y-1.5">
            <LegalItem icon="👁️">access the data we hold about you,</LegalItem>
            <LegalItem icon="✏️">have inaccurate data corrected,</LegalItem>
            <LegalItem icon="🗑️">erasure (“right to be forgotten”) — e.g. your economy account or your server&apos;s data,</LegalItem>
            <LegalItem icon="⏸️">restriction of processing and objection,</LegalItem>
            <LegalItem icon="📦">data portability (we can export your data in a machine-readable format),</LegalItem>
            <LegalItem icon="🏛️">lodge a complaint with a supervisory authority — in the Czech Republic the ÚOOÚ (uoou.gov.cz).</LegalItem>
          </ul>
          <p>
            To exercise any right, contact us on the{' '}
            <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">support server</a>{' '}
            — we respond without undue delay, at the latest within 30 days. The only automated decision-making is done by
            Pogxyz Shield (only on servers that enabled it) and has limited impact — hiding a message or a temporary
            timeout, always with the option of human review. We do no profiling for advertising or other purposes, and the
            service is not directed at children under 13.
          </p>
        </LegalSection>
      </LegalPage>
    );
  }

  return (
    <LegalPage
      title="🔒 Zásady ochrany soukromí & GDPR"
      updated="31. 10. 2026"
      intro="Tyto zásady pokrývají bota Pogxyz včetně jeho eventů a ekonomiky i web pogxyzbot.com. Sbíráme jen to, co funkce doopravdy potřebují — nic víc."
    >
      <LegalSection icon="🛡️" tone={0} title="Kdo je správcem údajů">
        <p>
          Správcem údajů je provozovatel projektu PogXyz (fyzická osoba, Česká republika). Nejrychlejší cesta, jak nás
          ohledně soukromí kontaktovat, je{' '}
          <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">náš support Discord server</a>.
        </p>
      </LegalSection>

      <LegalSection icon="🤖" tone={1} title="Co ukládá bot PogXyz">
        <ul className="space-y-1.5">
          <LegalItem icon="🏠">ID, název a ikonu serveru; nastavení zvolená správci (kanály, role, texty, prefix),</LegalItem>
          <LegalItem icon="⚠️">varování a moderační akce (ID uživatele, ID moderátora, důvod, čas — s pevným stropem na server),</LegalItem>
          <LegalItem icon="🎫">záznamy ticketů (ID kanálu, zakladatel, odpovědi z formuláře, stav); transkripty ticketů se ukládají jako soubor do log kanálu zvoleného správci přímo na Discordu — ne do naší databáze,</LegalItem>
          <LegalItem icon="📈">leveling (ID uživatele + XP) a souhrnné statistiky (denní počty zpráv, příchodů/odchodů a členů — nikdy obsah zpráv),</LegalItem>
          <LegalItem icon="🎛️">mapování role menu a info panelů (ID zpráv a rolí).</LegalItem>
        </ul>
      </LegalSection>

      <LegalSection icon="🎉" tone={3} title="Co ukládají eventy a ekonomika">
        <ul className="space-y-1.5">
          <LegalItem icon="🎁">giveawaye (výhra, ID pořadatele, ID účastníků, ID výherců) a předlohy giveawayí,</LegalItem>
          <LegalItem icon="🪙">ekonomické účty (ID uživatele, virtuální zůstatky, časy cooldownů, denní série, koupené položky),</LegalItem>
          <LegalItem icon="🛍️">položky obchodu nastavené správci,</LegalItem>
          <LegalItem icon="🧾">provozní stav a chybové logy (technické hlášky bez osobních údajů).</LegalItem>
        </ul>
      </LegalSection>

      <LegalSection icon="🛡️" tone={5} title="Pogxyz Shield — AI moderace (jen pokud ji server zapne)">
        <p>
          Shield je volitelná funkce. Zapnout ji může jen správce serveru a jen po výslovném potvrzení, že rozumí
          zpracování popsanému níže. Na serverech, kde je vypnutá, se nic z toho neděje.
        </p>
        <ul className="space-y-1.5">
          <LegalItem icon="⚙️">Každou zprávu nejdřív zkontroluje náš lokální engine přímo v botovi — nic se nikam neposílá ani neukládá.</LegalItem>
          <LegalItem icon="🤖">Jen <strong className="text-white">podezřelé</strong> zprávy se spolu s několika (max. 6) předchozími zprávami z kanálu pošlou k posouzení AI Claude společnosti Anthropic. Před odesláním odstraníme jména i Discord ID — autoři jsou nahrazeni zkratkami (U1, U2…) a odkazy zkráceny.</LegalItem>
          <LegalItem icon="🗂️">Když Shield zasáhne, uložíme záznam případu: ID uživatele a kanálu, kategorii, závažnost, zdůvodnění, provedené opatření a <strong className="text-white">zkrácený úryvek zprávy (max. 300 znaků)</strong>. Záznam se automaticky smaže po 7, 14 nebo 30 dnech (podle nastavení serveru); správce ho může smazat kdykoli dřív.</LegalItem>
          <LegalItem icon="📊">Souhrnné statistiky (jen počty případů podle kategorií) držíme 35 dní. Při označení „falešný poplach“ si pamatujeme jen otisk (hash) zprávy, ne její text.</LegalItem>
          <LegalItem icon="⚖️">Shield činí automatizovaná rozhodnutí s omezeným dopadem — skrytí zprávy nebo dočasné ztlumení. <strong className="text-white">Nikdy nebanuje.</strong> Každý zásah vidí tým serveru a ty máš právo na lidské přezkoumání: tlačítko „Odvolat se“ v soukromé zprávě (čl. 22 odst. 3 GDPR).</LegalItem>
          <LegalItem icon="💛">Pokud zpráva naznačuje, že ti není dobře, Shield tě netrestá — pošle ti kontakty na krizové linky a diskrétně upozorní tým serveru.</LegalItem>
        </ul>
        <p>
          Právním základem je oprávněný zájem na bezpečí komunity a ochraně jejích členů (čl. 6 odst. 1 písm. f) GDPR).
          Data z API se podle smluvních podmínek Anthropic ve výchozím stavu nepoužívají k trénování AI modelů.
          Příkazem <code>/shield info</code> si kdykoli ověříš, jestli je Shield na serveru zapnutý.
        </p>
      </LegalSection>

      <LegalSection icon="🌐" tone={4} title="Co zpracovává web">
        <p>
          Při přihlášení přes Discord OAuth2 web získává tvé Discord ID, uživatelské jméno, avatar a seznam serverů —
          výhradně pro zobrazení dashboardu a ověření oprávnění. Tato data žijí v šifrované session cookie (JWT)
          a <strong className="text-white">do naší databáze se neukládají</strong>. Web dále používá Cloudflare
          Turnstile jako ochranu proti botům.
        </p>
      </LegalSection>

      <LegalSection icon="📋" tone={2} title="Nábory do týmu (/application)">
        <p>Pokud na stránce /application odešleš přihlášku do týmu, ukládáme navíc:</p>
        <ul className="space-y-1.5">
          <LegalItem icon="👤">tvé Discord ID, uživatelské jméno a avatar (aby tým věděl, kdo se hlásí),</LegalItem>
          <LegalItem icon="✍️">tvé odpovědi na otázky náboru — jedinou osobní otázkou je <strong className="text-white">potvrzení, že ti je alespoň 16 let</strong>; zbytek se týká předchozích zkušeností, názvů serverů, kde jsi působil/a, a otázek k dané roli,</LegalItem>
          <LegalItem icon="⚖️">rozhodnutí (schváleno/zamítnuto), kdy padlo a ID člena týmu, který rozhodl.</LegalItem>
        </ul>
        <p>
          Přihlášky vidí pouze staff tým bota. Vyřízené přihlášky vyšší staff pravidelně maže a o smazání té své můžeš
          kdykoli požádat na support serveru.
        </p>
      </LegalSection>

      <LegalSection icon="🚫" tone={5} title="Co neukládáme">
        <ul className="space-y-1.5">
          <LegalItem icon="💬">obsah běžných zpráv (počítáme jen souhrnné počty; prefix příkazy se zpracují v paměti) — jedinou výjimkou je zkrácený úryvek zprávy, kterou zachytil Pogxyz Shield (viz výše),</LegalItem>
          <LegalItem icon="🔑">hesla (přihlášení řeší výhradně Discord),</LegalItem>
          <LegalItem icon="💳">platební údaje (platby zpracovává Ko-fi),</LegalItem>
          <LegalItem icon="📍">IP adresy, otisky zařízení ani polohu v naší databázi.</LegalItem>
        </ul>
      </LegalSection>

      <LegalSection icon="🗄️" tone={2} title="Kde data leží a jak dlouho">
        <p>
          Data jsou uložena v databázi Upstash Redis a u hostingových partnerů (PebbleHost — boti, Vercel — web).
          Přístup je chráněný tajnými klíči, které zná jen provozovatel. Doba uchování:
        </p>
        <ul className="space-y-1.5">
          <LegalItem icon="⏳">vstupy do giveawayí se mažou automaticky 14 dní po jejich konci,</LegalItem>
          <LegalItem icon="⏳">statistiky držíme 31 dní, moderační a chybové logy mají pevný strop,</LegalItem>
          <LegalItem icon="⏳">případy Pogxyz Shield se mažou automaticky po 7–30 dnech (podle nastavení serveru), jejich souhrnné počty po 35 dnech,</LegalItem>
          <LegalItem icon="⏳">po odebrání bota ze serveru se všechna data toho serveru <strong className="text-white">automaticky a nenávratně smažou do 7 dnů</strong> (ochranná lhůta pro případ omylem vyhozeného bota); o okamžitý výmaz můžeš požádat na support serveru.</LegalItem>
        </ul>
      </LegalSection>

      <LegalSection icon="🍪" tone={0} title="Cookies">
        <p>
          Web používá jen technické cookies: přihlašovací session, volbu jazyka a ověření Cloudflare Turnstile.
          Žádné sledovací ani reklamní cookies, žádné analytické profilování.
        </p>
      </LegalSection>

      <LegalSection icon="🤝" tone={1} title="Zpracovatelé a třetí strany">
        <p>Data nikdy neprodáváme. Zpracovávají je pro nás jen služby nutné k provozu:</p>
        <ul className="space-y-1.5">
          <LegalItem icon="💬">Discord (platforma), 🗄️ Upstash (databáze), ▲ Vercel (hosting webu),</LegalItem>
          <LegalItem icon="🖥️">PebbleHost (hosting botů), ☁️ Cloudflare (Turnstile), ☕ Ko-fi (platby),</LegalItem>
          <LegalItem icon="🧠">Anthropic (AI Claude) — jen pro Pogxyz Shield na serverech, které ho zapnuly, a jen pseudonymizovaný text podezřelých zpráv.</LegalItem>
        </ul>
        <p>
          Někteří poskytovatelé sídlí mimo EU (USA). Předávání se opírá o standardní smluvní doložky EU (SCC),
          případně o rozhodnutí o odpovídající ochraně (EU–US Data Privacy Framework).
        </p>
      </LegalSection>

      <LegalSection icon="⚖️" tone={3} title="GDPR — právní základ a tvá práva">
        <p>
          Údaje zpracováváme na základě čl. 6 odst. 1 písm. b) GDPR (poskytnutí služby, o kterou jsi požádal/a přidáním
          bota nebo přihlášením) a písm. f) (oprávněný zájem na bezpečnosti, prevenci zneužití a provozních logách).
          Podle GDPR máš právo na:
        </p>
        <ul className="space-y-1.5">
          <LegalItem icon="👁️">přístup k údajům, které o tobě vedeme,</LegalItem>
          <LegalItem icon="✏️">opravu nepřesných údajů,</LegalItem>
          <LegalItem icon="🗑️">výmaz („právo být zapomenut") — např. svůj ekonomický účet nebo data celého serveru,</LegalItem>
          <LegalItem icon="⏸️">omezení zpracování a vznesení námitky,</LegalItem>
          <LegalItem icon="📦">přenositelnost údajů (data ti umíme vyexportovat ve strojově čitelném formátu),</LegalItem>
          <LegalItem icon="🏛️">podání stížnosti u dozorového úřadu — v ČR je jím ÚOOÚ (uoou.gov.cz).</LegalItem>
        </ul>
        <p>
          Pro uplatnění kteréhokoli práva nás kontaktuj na{' '}
          <a href={SUPPORT_INVITE} target="_blank" rel="noopener noreferrer" className="text-brand-300 hover:text-brand-200">support serveru</a>{' '}
          — vyřídíme to bez zbytečného odkladu, nejpozději do 30 dnů. Jediné automatizované rozhodování provádí
          Pogxyz Shield (jen na serverech, které ho zapnuly) a má omezený dopad — skrytí zprávy nebo dočasné ztlumení,
          vždy s možností lidského přezkoumání. Neprovádíme profilování pro reklamu ani jiné účely a služba není určena
          dětem mladším 13 let.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
