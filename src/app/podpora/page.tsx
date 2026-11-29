import type { Metadata } from 'next';
import Link from 'next/link';
import { site } from '@/lib/site';
import { getLocale } from '@/lib/i18n-server';
import { Reveal } from '@/components/Reveal';
import { Footer } from '@/components/Footer';
import { IconLifeBuoy, IconDashboard, IconCoffee } from '@/components/icons';

export const metadata: Metadata = { title: 'Podpora / Support — Pogxyz' };
export const dynamic = 'force-dynamic';

const T = {
  cs: {
    back: '← Zpět na úvod',
    h1a: 'Potřebuješ', h1b: 'pomoct?',
    sub: 'Jsme tu pro tebe. Vyber si, co ti nejvíc pomůže. 💜',
    cards: [
      { icon: '🛟', title: 'Discord server podpory', desc: 'Nejrychlejší cesta k pomoci. Založ ticket nebo napiš do chatu — ozveme se co nejdřív.', label: 'Připojit se na server' },
      { icon: '📊', title: 'Dashboard', desc: 'Většinu věcí vyřešíš sám — nastavení bota, role, tickety i statistiky na pár kliknutí.', label: 'Otevřít dashboard' },
      { icon: '☕', title: 'Podpoř projekt', desc: 'Líbí se ti Pogxyz? Podpoř provoz serverů a vývoj nových funkcí na Ko-fi.', label: 'Přejít na Ko-fi' },
    ],
    tip: 'Tip: na serveru podpory stačí použít', tip2: 'a tým se ti ozve přímo v soukromém kanálu. 🎫',
  },
  en: {
    back: '← Back to home',
    h1a: 'Need a', h1b: 'hand?',
    sub: 'We are here for you. Pick whatever helps you the most. 💜',
    cards: [
      { icon: '🛟', title: 'Support Discord server', desc: 'The fastest way to get help. Open a ticket or write in chat — we will get back to you shortly.', label: 'Join the server' },
      { icon: '📊', title: 'Dashboard', desc: 'Most things you can solve yourself — bot settings, roles, tickets and stats in a few clicks.', label: 'Open dashboard' },
      { icon: '☕', title: 'Support the project', desc: 'Enjoying Pogxyz? Help cover hosting and new features on Ko-fi.', label: 'Go to Ko-fi' },
    ],
    tip: 'Tip: on the support server just use', tip2: 'and the team will reach you in a private channel. 🎫',
  },
} as const;

export default async function SupportPage() {
  const lang = await getLocale();
  const t = T[lang];
  const hrefs = [site.supportServer, site.dashboardPath, site.kofiUrl];
  const external = [true, false, true];
  const cardIcons = [
    <IconLifeBuoy key="l" width={22} height={22} />,
    <IconDashboard key="d" width={22} height={22} />,
    <IconCoffee key="c" width={22} height={22} />,
  ];
  const cardTones = [
    'bg-brand-500/15 text-brand-300 ring-brand-400/25',
    'bg-sky-500/15 text-sky-300 ring-sky-400/25',
    'bg-accent-400/15 text-accent-300 ring-accent-400/25',
  ];

  return (
    <>
      <main className="min-h-screen px-5 pb-24 pt-20">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-600/25 blur-[130px]" aria-hidden />
        <div className="container-page">
          <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-white">{t.back}</Link>

          <Reveal className="winter-support mx-auto mt-12 max-w-2xl text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-brand-500/15 text-4xl ring-1 ring-brand-400/25">🛟</div>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {t.h1a} <span className="gradient-text">{t.h1b}</span>
            </h1>
            <p className="mt-4 text-lg text-slate-300/90">{t.sub}</p>
          </Reveal>

          <div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-3">
            {t.cards.map((c, i) => (
              <Reveal key={c.title} delay={i * 0.1}>
                <div className={`card card-hover flex h-full flex-col text-center ${i === 0 ? 'border-brand-400/40 shadow-glow-sm' : ''}`}>
                  <div className={`mx-auto grid h-12 w-12 place-items-center rounded-2xl ring-1 ${cardTones[i]}`}>{cardIcons[i]}</div>
                  <h2 className="mt-4 text-lg font-semibold text-white">{c.title}</h2>
                  <p className="mt-2 flex-1 text-sm text-slate-400">{c.desc}</p>
                  <a
                    href={hrefs[i]}
                    target={external[i] ? '_blank' : undefined}
                    rel={external[i] ? 'noopener noreferrer' : undefined}
                    className={`${i === 0 ? 'btn-primary' : 'btn-ghost'} mt-5 w-full`}
                  >
                    {c.label}
                  </a>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.25} className="mx-auto mt-12 max-w-xl text-center">
            <p className="text-sm text-slate-500">
              {t.tip} <code className="rounded bg-white/5 px-1.5 py-0.5 text-brand-200">/openticket</code> {t.tip2}
            </p>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  );
}
