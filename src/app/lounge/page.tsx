import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Reveal } from '@/components/Reveal';
import { LoungeScene } from '@/components/LoungeScene';
import { LoungeRadio } from '@/components/LoungeRadio';
import { getBotInfo } from '@/lib/discord';
import { DICT } from '@/lib/i18n';
import { getLocale } from '@/lib/i18n-server';

export const metadata: Metadata = { title: 'Lounge — Pogxyz' };
export const dynamic = 'force-dynamic';

const T = {
  cs: {
    badge: 'Chill zóna', h1: 'Pogxyz', h2: 'Lounge',
    sub: 'Zpomal, nalij si něco teplého a dej si pauzu. V pozadí hraje rádio, kocour podřimuje na gauči a nikdo nikam nespěchá. 💜',
    scene: 'Klídek v obýváku',
    who: 'Kocour Pog se natáhl na gauč s hrnkem čaje, rádio hraje a lampa svítí do noci.',
    radioH: 'Rádio na stolku', radioSub: 'Vyber si track a nech to hrát.',
  },
  en: {
    badge: 'Chill zone', h1: 'Pogxyz', h2: 'Lounge',
    sub: 'Slow down, grab something warm and take a break. The radio is on, the cat is dozing on the couch and nobody is in a hurry. 💜',
    scene: 'Cozy living room',
    who: 'Pog the cat is stretched out on the couch with a cup of tea, the radio is playing and the lamp glows into the night.',
    radioH: 'Radio on the table', radioSub: 'Pick a track and let it roll.',
  },
} as const;

export default async function LoungePage() {
  const lang = await getLocale();
  const t = T[lang];
  const bot = await getBotInfo().catch(() => null);

  return (
    <>
      <Navbar botAvatar={bot?.avatar ?? null} botName={bot?.username ?? null} lang={lang} />
      <main className="relative overflow-hidden">
        {/* Hero */}
        <section className="winter-gathering relative pt-32 sm:pt-40">
          <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
          <div className="pointer-events-none absolute left-1/2 top-16 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-600/25 blur-[130px] blob-anim" aria-hidden />
          <div className="pointer-events-none absolute right-[12%] top-40 -z-10 h-72 w-72 rounded-full bg-fuchsia-500/15 blur-[110px] blob-anim-slow" aria-hidden />
          <div className="pointer-events-none absolute left-[10%] top-56 -z-10 h-64 w-64 rounded-full bg-accent-400/10 blur-[100px] blob-anim" aria-hidden />

          <div className="container-page relative text-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-brand-200">
                <span className="h-1.5 w-1.5 animate-pulse-slow rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400" />
                {t.badge}
              </span>
              <h1 className="mx-auto mt-7 max-w-3xl text-balance text-5xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl">
                {t.h1} <span className="gradient-text">{t.h2}</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg text-slate-300/90">{t.sub}</p>
            </Reveal>
          </div>
        </section>

        {/* Scéna */}
        <section className="relative py-12">
          <div className="container-page">
            <Reveal>
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-2 shadow-glow-sm sm:p-4">
                <LoungeScene className="h-auto w-full rounded-2xl" />
              </div>
            </Reveal>
            <Reveal delay={0.1} className="mx-auto mt-6 max-w-2xl text-center">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-accent-300">{t.scene}</h2>
              <p className="mt-2 text-slate-300/90">{t.who}</p>
            </Reveal>
          </div>
        </section>

        {/* Rádio */}
        <section className="relative pb-24">
          <div className="container-page">
            <Reveal className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">🎶 {t.radioH}</h2>
              <p className="mt-3 text-slate-300/90">{t.radioSub}</p>
            </Reveal>
            <Reveal delay={0.08}>
              <LoungeRadio lang={lang} />
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
