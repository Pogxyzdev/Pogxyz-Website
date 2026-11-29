import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { PogCatPeek } from '@/components/PogCat';
import { IconShield, IconTicket, IconSliders, IconGift, IconTerminal } from '@/components/icons';
import { getBotInfo } from '@/lib/discord';
import { getLocale } from '@/lib/i18n-server';
import { isRelease10Enabled } from '@/lib/release-availability';
import styles from '@/components/release.module.css';
import '../../landing-v11.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  if (!isRelease10Enabled()) return { title: 'Pogxyz', robots: { index: false, follow: false } };
  const cs = (await getLocale()) === 'cs';
  return { title: 'Pogxyz — Version 1.0', description: cs ? 'Všechno, co máš s Pogxyz 1.0 po ruce: moderace, tickety, ověřování, komunitní hry a přehledný dashboard.' : 'Explore Pogxyz 1.0: moderation, tickets, verification, community games and a clearer dashboard.' };
}

export default async function Version10Page() {
  // Never derive publication from the countdown date or a client query parameter.
  if (!isRelease10Enabled()) notFound();
  const lang = await getLocale(), cs = lang === 'cs';
  const [bot, session] = await Promise.all([getBotInfo(), auth()]);
  const sections = [
    { id: 'protection', icon: <IconShield width={22} height={22} />, title: cs ? 'Pravidla, která mají oporu.' : 'Give your rules some backup.', lead: cs ? 'Od prvního příchodu člena až po běžný provoz chatu.' : 'From a member’s first visit to the everyday life of your chat.', points: cs ? ['Automod hlídá spam, opakované zprávy, pozvánky, odkazy i hromadné zmínky. Pravidla, výjimky a reakci nastavíš podle svého serveru.', 'Ověřování propojuje přihlášení přes Discord, CAPTCHA a kontrolu stáří účtu. Po úspěšném ověření člen dostane vybranou roli.', 'Moderátorské akce mají vlastní přehled, aby tým věděl, co už se řešilo.'] : ['Automod checks spam, repeated messages, invites, links and mass mentions. Choose rules, exceptions and responses for your server.', 'Member verification combines Discord sign-in, CAPTCHA and an account age check. Successful members receive the role you choose.', 'A dedicated moderation history helps your team see what has already been handled.'] },
    { id: 'tickets', icon: <IconTicket width={22} height={22} />, title: cs ? 'Podpora s jasným přehledem.' : 'Support with a clear handover.', lead: cs ? 'Dotazy patří do ticketů. Řešitel i člen pak vědí, na čem jsou.' : 'Keep questions in tickets so staff and members know where things stand.', points: cs ? ['V dashboardu nastavíš typy ticketů, kanály a role podpory.', 'Příkaz /ticketinfo ukáže autora, stav a řešitele ticketu. /ticketrename pomůže podpoře přejmenovat aktivní ticket, pokud to povolíš.', 'Vzhled panelu a instrukce přizpůsobíš tomu, co tvoje komunita opravdu potřebuje.'] : ['Configure ticket types, channels and support roles in the dashboard.', '/ticketinfo shows a ticket’s owner, status and assignee. If enabled, /ticketrename lets support rename an active ticket.', 'Customize the panel and its instructions around what your community actually needs.'] },
    { id: 'community', icon: <IconGift width={22} height={22} />, title: cs ? 'Prostor i pro něco zábavného.' : 'Make room for the fun parts.', lead: cs ? 'Soutěže, sezónní akce a malé důvody vrátit se na server.' : 'Giveaways, seasonal activities and small reasons to come back.', points: cs ? ['Giveawaye a sezónní eventy jsou součástí hlavního Pogxyz bota.', 'Komunitu můžeš zapojit pomocí miniher, ekonomiky, úspěchů a odměn za aktivitu.', 'Starboard uchová oblíbené příspěvky. Dočasné hlasové kanály nabídnou členům vlastní prostor.'] : ['Giveaways and seasonal events are part of the main Pogxyz bot.', 'Bring members together with minigames, an economy, achievements and activity rewards.', 'Starboard keeps favorite messages in view. Temporary voice channels give members a space of their own.'] },
    { id: 'daily-tools', icon: <IconTerminal width={22} height={22} />, title: cs ? 'Malé nástroje. Každý den.' : 'Useful little things. Every day.', lead: cs ? 'Příkazy, které šetří pár kliknutí i zapomenutou povinnost.' : 'Commands that save a few clicks and an easily forgotten task.', points: cs ? ['/remind vytvoří osobní připomínku. Přes /afk dáš ostatním vědět, že jsi chvíli pryč.', '/loa pomůže týmu vyřídit žádosti o nepřítomnost a udržet přehled o dostupnosti.', '/help vysvětlí dostupné příkazy. /diagnose pomůže správci najít běžné problémy s nastavením.'] : ['/remind creates a personal reminder. /afk lets others know you are away for a while.', '/loa helps your staff manage leave requests and keep track of availability.', '/help explains available commands. /diagnose helps administrators find common setup problems.'] },
    { id: 'dashboard', icon: <IconSliders width={22} height={22} />, title: cs ? 'Nastavení, ve kterém se vyznáš.' : 'Settings that make sense.', lead: cs ? 'Jeden dashboard pro věci, které na svém serveru používáš.' : 'One dashboard for the things your server actually uses.', points: cs ? ['Přehlednější výběr serveru a rozdělení funkcí do sekcí.', 'Vyhledávání kanálů a rolí, možnost zrušit neuložené změny a srozumitelné potvrzení uložení.', 'České i anglické rozhraní, světlý i tmavý vzhled a uspořádání pro mobil. Jazyk bota pro členy nastavíš zvlášť pro každý server.'] : ['A clearer server picker and settings grouped into useful sections.', 'Search channels and roles, discard unsaved changes and see when your settings have been saved.', 'Czech and English interfaces, light and dark themes and layouts for smaller screens. Configure the bot’s language separately for each server.'] },
  ];
  return <div className="landing-shell">
    <Navbar lang={lang} botAvatar={bot?.avatar ?? null} botName={bot?.username ?? null} user={session?.user ? { name: session.user.name, image: session.user.image } : null} />
    <main className={`container-page ${styles.page}`}>
      <Link href="/" className={styles.back}><span aria-hidden="true">←</span>{cs ? 'Zpět na hlavní stránku' : 'Back to the homepage'}</Link>
      <header className={`winter-release ${styles.hero}`}>
        <div><span className={styles.version}>Pogxyz Version 1.0</span><h1>{cs ? 'Tvůj server.' : 'Your server.'}<br /><em>{cs ? 'Další kapitola.' : 'The next chapter.'}</em></h1><p className={styles.intro}>{cs ? 'Pogxyz 1.0 spojuje každodenní správu serveru s věcmi, kvůli kterým se lidé rádi vracejí. Tady najdeš přehled funkcí, které máš od teď po ruce.' : 'Pogxyz 1.0 brings everyday server management together with the things that make people want to return. Here is a look at the tools you have at hand.'}</p></div>
        <div className={styles.heroCat} aria-hidden="true"><PogCatPeek /></div>
      </header>
      <nav className={styles.jumpLinks} aria-label={cs ? 'Obsah verze 1.0' : 'Version 1.0 contents'}>{sections.map((section, i) => <a key={section.id} href={`#${section.id}`}>{String(i + 1).padStart(2, '0')} · {cs ? ['Ochrana', 'Tickety', 'Komunita', 'Příkazy', 'Dashboard'][i] : ['Protection', 'Tickets', 'Community', 'Commands', 'Dashboard'][i]}</a>)}</nav>
      {sections.map((section, i) => <section key={section.id} id={section.id} className={styles.feature}><span className={styles.number}>/{String(i + 1).padStart(2, '0')}</span><div><span className="text-brand-300" aria-hidden="true">{section.icon}</span><h2>{section.title}</h2><p className={styles.featureLead}>{section.lead}</p></div><ul>{section.points.map(point => <li key={point}>{point}</li>)}</ul></section>)}
      <aside className={styles.closing}><div><h2>{cs ? 'Začni tím, co tvůj server potřebuje.' : 'Start with what your server needs.'}</h2><p>{cs ? 'Vyber server, zapni užitečné funkce a dolaď je se svým týmem.' : 'Choose your server, enable the useful parts and fine-tune them with your team.'}</p></div><Link href="/dashboard" className={styles.releaseLink}>{cs ? 'Otevřít dashboard' : 'Open dashboard'}<span aria-hidden="true">↗</span></Link></aside>
    </main>
    <Footer />
  </div>;
}
