import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Reveal } from '@/components/Reveal';
import { PogCat } from '@/components/PogCat';
import { BuilderCat, WrenchPeekCat } from '@/components/ConstructionCat';
import { SignInButton, SignOutButton } from '@/components/AuthButtons';
import {
  IconChart, IconSparkles, IconShield, IconTerminal, IconCoffee, IconExternal,
  IconRocket, IconLock, IconCheck, IconZap, IconBadgeCheck, IconHeart,
} from '@/components/icons';
import { getBotInfo } from '@/lib/discord';
import { verifyEarlyAccess } from '@/lib/earlyAccess';
import { verifySeniorStaff } from '@/lib/staff';
import { getEaAnnouncements, getEaPosts, type EaFeedItem } from '@/lib/redis';
import { EarlyAccessHub } from './EarlyAccessHub';
import { MusicFeaturePreview } from './MusicFeaturePreview';
import { site } from '@/lib/site';
import { DICT, type Locale } from '@/lib/i18n';
import { getLocale } from '@/lib/i18n-server';

export const metadata: Metadata = { title: 'Early Access — Pogxyz', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Status = 'done' | 'soon' | 'progress' | 'planned';
const STATUS_STYLE: Record<Status, string> = {
  done: 'bg-emerald-500/20 text-emerald-300 ring-emerald-400/40',
  soon: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  progress: 'bg-accent-400/15 text-accent-300 ring-accent-400/30',
  planned: 'bg-brand-500/15 text-brand-200 ring-brand-400/25',
};
const TILE = [
  'bg-brand-500/15 text-brand-300 ring-brand-400/25',
  'bg-accent-400/15 text-accent-300 ring-accent-400/25',
  'bg-rose-500/15 text-rose-300 ring-rose-400/25',
  'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25',
  'bg-sky-500/15 text-sky-300 ring-sky-400/25',
  'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-400/25',
];

// Aktuální stav roadmapy. Věci, které jsou live už dlouho (Automod 2.0,
// Leveling, Statistiky serveru), ze seznamu vypadly — tohle jsou novinky.
function memberFeatures(lang: Locale): { icon: ReactNode; t: string; d: string; s: Status; preview?: 'music' }[] {
  const cs = lang === 'cs';
  return [
    { icon: <IconSparkles width={20} height={20} />, s: 'done', t: cs ? '🎪 Sezónní eventy' : '🎪 Seasonal events', d: cs ? 'Event creator v dashboardu: vánoční, velikonoční a halloweenská šablona. Členové píšou sváteční fráze, sbírají sezónní měnu a bot udržuje živý žebříčkový kanál.' : 'Event creator in the dashboard: Christmas, Easter and Halloween templates. Members type festive phrases, collect seasonal currency and the bot keeps a live leaderboard channel.' },
    { icon: <IconZap width={20} height={20} />, s: 'done', t: 'Starboard', d: cs ? 'Síň slávy pro nejlepší zprávy — dost ⭐ reakcí a zpráva se zvěční ve vybraném kanálu.' : 'Hall of fame for the best messages — enough ⭐ reactions and the message gets immortalized.' },
    { icon: <IconSparkles width={20} height={20} />, s: 'progress', preview: 'music', t: cs ? 'Hudba ve voice kanálech' : 'Voice channel music', d: cs ? 'Fronta skladeb, ovládací příkazy, DJ role i výběr kanálu pro hudební příkazy. Přehrávání vyžaduje připojený Lavalink server.' : 'Track queues, playback controls, DJ roles and a dedicated command channel. Playback requires a connected Lavalink server.' },
    { icon: <IconChart width={20} height={20} />, s: 'done', t: cs ? 'Ekonomika & minihry' : 'Economy & minigames', d: cs ? 'Pogxyz: serverová měna, denní odměny, práce, kasino, obchod, dropy i achievementy. Vše laditelné v dashboardu.' : 'Pogxyz: server currency, daily rewards, work, casino, shop, drops and achievements. All tunable in the dashboard.' },
    { icon: <IconHeart width={20} height={20} />, s: 'done', t: cs ? 'Giveawaye & reaction roles' : 'Giveaways & reaction roles', d: cs ? 'Propracované giveawaye s předlohami a požadavky (Pogxyz) + role menu hlavního bota.' : 'Polished giveaways with templates and requirements (Pogxyz) + the main bot’s role menus.' },
    { icon: <IconTerminal width={20} height={20} />, s: 'planned', t: cs ? 'Vlastní příkazy' : 'Custom commands', d: cs ? 'Naklikáš si vlastní příkazy přímo v dashboardu. Bez řádku kódu.' : 'Build your own commands right in the dashboard. No code.' },
    { icon: <IconShield width={20} height={20} />, s: 'planned', t: cs ? 'Soutěže & turnaje' : 'Contests & tournaments', d: cs ? 'Další generace eventů — soutěže, turnaje a týmové výzvy pro celou komunitu.' : 'The next generation of events — contests, tournaments and team challenges for the whole community.' },
  ];
}

function TapeText({ text }: { text: string }) {
  const chunk = Array(6).fill(`⚠ ${text} `).join(' ');
  return (
    <div className="tape-marquee" aria-hidden>
      <span className="whitespace-pre px-2 font-mono text-lg font-bold tracking-[0.3em] text-accent-300">{chunk}</span>
      <span className="whitespace-pre px-2 font-mono text-lg font-bold tracking-[0.3em] text-accent-300">{chunk}</span>
    </div>
  );
}

export default async function EarlyAccessPage() {
  const lang = await getLocale();
  const t = DICT[lang].early;
  const [bot, access] = await Promise.all([getBotInfo().catch(() => null), verifyEarlyAccess()]);
  const granted = access.state === 'granted';
  // Feed hubu se načítá JEN pro odemčené uživatele (fail-closed).
  const [announcements, posts, seniorCheck] = granted
    ? await Promise.all([getEaAnnouncements(), getEaPosts(), verifySeniorStaff()])
    : [[], [], null];
  const feed: EaFeedItem[] = [...announcements, ...posts];

  return (
    <>
      <Navbar botAvatar={bot?.avatar ?? null} botName={bot?.username ?? null} lang={lang} />
      <main className="relative overflow-hidden">
        {/* Úvodní hero */}
        <section className="winter-gathering relative pt-32 sm:pt-40">
          <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
          <div className="pointer-events-none absolute left-1/2 top-16 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-accent-400/[0.12] blur-[120px] blob-anim" aria-hidden />
          <div className="pointer-events-none absolute right-[12%] top-56 -z-10 h-72 w-72 rounded-full bg-brand-600/25 blur-[110px] blob-anim-slow" aria-hidden />

          <div className="container-page relative text-center">
            <Reveal>
              <div className="ea-emblem" aria-hidden><IconRocket width={32} height={32}/></div>
              <span className="ea-badge"><IconSparkles width={14} height={14}/>{t.badge}</span>
              <h1 className="mx-auto mt-7 max-w-3xl text-balance text-5xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl">
                {t.h1} <span className="ea-gold">{t.h2}</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg text-slate-300/90">{lang==='cs'?'Nahlédni do zákulisí Pogxyz. Sleduj novinky, objevuj připravované funkce a pomoz svému parťákovi růst.':'Step behind the scenes of Pogxyz. Follow updates, explore upcoming features and help your sidekick grow.'}</p>
<div className="ea-benefits">{[
{Icon:IconRocket,title:lang==='cs'?'Blíž novinkám':'Upcoming features',text:lang==='cs'?'Přehled toho, co chystáme a na čem právě pracujeme.':'See what we are planning and working on.'},
{Icon:IconTerminal,title:lang==='cs'?'Přímo ze zákulisí':'Behind the scenes',text:lang==='cs'?'Oznámení a příspěvky vývojového týmu na jednom místě.':'Team announcements and development posts in one place.'},
{Icon:IconHeart,title:lang==='cs'?'Tvůj hlas je slyšet':'Your voice matters',text:lang==='cs'?'Poděl se o nápady a zpětnou vazbu na našem Discordu.':'Share ideas and feedback on our Discord.'}
].map(({Icon,title,text})=><div className="ea-benefit" key={title}><Icon width={21} height={21}/><div><strong>{title}</strong><p>{text}</p></div></div>)}</div>
            </Reveal>
          </div>
        </section>

        {/* Staveniště: pásky + bušící kočka (nad přihlášením) */}
        <section className="relative mt-2 pb-4">
          <Reveal>
            <div className="relative mx-auto h-[300px] max-w-5xl sm:h-[330px]">
              <div className="hazard-tape absolute left-[-8%] right-[-8%] top-[46%] h-11 -rotate-3 opacity-80" aria-hidden />
              <div className="absolute left-[-8%] right-[-8%] top-[58%] rotate-2">
                <div className="hazard-tape flex h-14 items-center overflow-hidden">
                  <div className="flex h-9 w-full items-center overflow-hidden border-y border-accent-400/40 bg-ink-950/85">
                    <TapeText text={t.tape} />
                  </div>
                </div>
              </div>
              <div className="absolute bottom-0 left-1/2 w-[340px] -translate-x-1/2 sm:w-[420px]">
                <BuilderCat className="h-auto w-full drop-shadow-[0_0_30px_rgba(139,92,246,0.25)]" />
              </div>
              <div className="pointer-events-none absolute right-[4%] top-[46%] hidden h-[92px] w-40 -translate-y-full overflow-hidden sm:block" aria-hidden>
                <WrenchPeekCat className="h-auto w-full" />
              </div>
            </div>
          </Reveal>
        </section>

        {/* BRÁNA / ČLENSKÁ SEKCE — hlavní obsah, vycentrovaný pod kočkami */}
        <section className="relative pb-20 pt-4">
          <div className="container-page">
            {granted ? (
              <MembersArea
                lang={lang}
                name={access.state === 'granted' ? access.name : null}
                isStaff={access.state === 'granted' && access.reason === 'staff'}
                feed={feed}
                isSenior={seniorCheck?.ok ?? false}
              />
            ) : (
              <GateCard lang={lang} access={access} />
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

/** Brána pro nepřihlášené / bez přístupu. */
function GateCard({ lang, access }: { lang: Locale; access: Awaited<ReturnType<typeof verifyEarlyAccess>> }) {
  const t = DICT[lang].early;
  const isGuest = access.state === 'guest';
  const deniedInfo = access.state === 'denied' ? access : null;
  const denied = !!deniedInfo;

  return (
    <div className="mx-auto max-w-xl">
      <Reveal>
        <div className="ea-gate relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" aria-hidden />
          <div className="relative">
            <div className="ea-gate-symbol"><IconLock width={23} height={23}/></div>
            <div className="mx-auto mt-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
              <IconLock width={13} height={13} className="text-accent-300" aria-hidden />
              {denied ? t.deniedTitle : t.gateTitle}
            </div>

            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">{denied ? t.deniedTitle : t.gateTitle}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-slate-300/90">{denied ? t.deniedSub : t.gateSub}</p>

            {deniedInfo?.misconfigured && (
              <p className="mx-auto mt-3 max-w-md rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-200/90">{t.misconfigNote}</p>
            )}

            <div className="mt-7 flex flex-col items-center gap-3">
              {isGuest ? (
                <>
                  <SignInButton className="btn w-full max-w-xs gap-2.5 bg-[#5865F2] text-white hover:bg-[#4752c4]" label={t.enter} callbackUrl="/early-access" />
                  <p className="text-xs text-slate-500">{t.enterHint}</p>
                </>
              ) : (
                <>
                  <a href={site.kofiUrl} target="_blank" rel="noopener noreferrer" className="btn-accent w-full max-w-xs">
                    <IconCoffee width={17} height={17} aria-hidden />
                    {t.deniedCta}
                  </a>
                  <div className="text-xs text-slate-500">
                    {deniedInfo?.name && <span>{t.signedAs} <span className="text-slate-300">{deniedInfo.name}</span> · </span>}
                    <span className="[&>button]:!text-slate-400 [&>button]:hover:!text-white"><SignOutButton label={t.notYou} /></span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </Reveal>

      {/* Jak to funguje */}
      <Reveal delay={0.1} className="mt-10">
        <h3 className="text-center text-sm font-semibold uppercase tracking-widest text-accent-300">{t.howTitle}</h3>
        <ol className="mx-auto mt-6 max-w-lg space-y-3">
          {t.how.map((step, i) => (
            <li key={step.t} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-500/20 text-sm font-bold text-brand-200 ring-1 ring-brand-400/30">{i + 1}</span>
              <div>
                <div className="font-semibold text-white">{step.t}</div>
                <div className="mt-0.5 text-sm text-slate-400">{step.d}</div>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
    </div>
  );
}

/** Členská sekce pro odemčené uživatele. */
function MembersArea({ lang, name, isStaff, feed, isSenior }: { lang: Locale; name: string | null; isStaff: boolean; feed: EaFeedItem[]; isSenior: boolean }) {
  const t = DICT[lang].early;
  const features = memberFeatures(lang);
  const statusLabel: Record<Status, string> = { done: t.statusDone, soon: t.statusSoon, progress: t.statusProgress, planned: t.statusPlanned };

  return (
    <div>
      {/* Uvítací banner */}
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-r from-emerald-600/15 via-ink-800/50 to-brand-600/15 p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" aria-hidden />
          <div className="relative flex flex-wrap items-center gap-5">
            <div className="h-20 w-20 shrink-0 animate-float">
              <PogCat className="h-full w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${isStaff ? 'bg-brand-500/15 text-brand-200 ring-brand-400/30' : 'bg-accent-400/15 text-accent-200 ring-accent-400/30'}`}>
                <IconBadgeCheck width={13} height={13} aria-hidden />
                {isStaff ? t.memberBadgeStaff : t.memberBadgeSub}
              </span>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                {t.welcomeBack}{name ? `, ${name}` : ''}! 🎉
              </h2>
              <p className="mt-1 text-sm text-slate-300/90">{t.membersSub}</p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Early Access Hub — oznámení + staff příspěvky */}
      <EarlyAccessHub feed={feed} isSenior={isSenior} lang={lang} />

      {/* Plánované funkce */}
      <Reveal delay={0.08} className="mt-10">
        <h3 className="text-lg font-bold text-white sm:text-xl">{t.membersTitle}</h3>
      </Reveal>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <Reveal key={f.t} delay={(i % 3) * 0.08}>
            {f.preview === 'music' ? (
              <MusicFeaturePreview lang={lang} title={f.t} description={f.d} status={statusLabel[f.s]} tileClass={TILE[i % TILE.length]} />
            ) : (
              <div className="card card-hover h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className={`grid h-11 w-11 place-items-center rounded-xl ring-1 ${TILE[i % TILE.length]}`}>{f.icon}</div>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ${STATUS_STYLE[f.s]}`}>{statusLabel[f.s]}</span>
                  </div>
                  <h4 className="mt-4 font-semibold text-white">{f.t}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.d}</p>
              </div>
            )}
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.2} className="mx-auto mt-12 max-w-xl text-center">
        <p className="flex items-center justify-center gap-2 text-sm text-slate-400">
          <IconCheck width={15} height={15} className="text-emerald-400" aria-hidden />
          {t.feedbackNote}
        </p>
        <a href={site.supportServer} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-5">
          {t.ctaDiscord}
          <IconExternal width={14} height={14} aria-hidden />
        </a>
      </Reveal>
    </div>
  );
}
