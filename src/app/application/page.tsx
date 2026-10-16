import type { Metadata } from 'next';
import Link from 'next/link';
import { auth } from '@/auth';
import { getAppForms, getAppSubmissions, type AppStatus } from '@/lib/redis';
import { getLocale } from '@/lib/i18n-server';
import { SignInButton } from '@/components/AuthButtons';
import { Reveal } from '@/components/Reveal';
import { LangSwitch } from '@/components/LangSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PogCat } from '@/components/PogCat';
import { ApplicationClient } from './ApplicationClient';

export async function generateMetadata():Promise<Metadata>{return {title:(await getLocale())==='en'?'Applications — Pogxyz':'Nábory — Pogxyz',robots:{index:false}};}
export const dynamic = 'force-dynamic';

const T = {
  cs: {
    loginTitle: 'Nábory PogXyz',
    loginSub: 'Chceš se přidat k týmu? Přihlas se přes Discord, vyber si nábor a vyplň přihlášku. Zabere to jen pár minut. 💜',
    login: 'Přihlásit se přes Discord',
    back: '← Zpět na úvod',
  },
  en: {
    loginTitle: 'PogXyz Applications',
    loginSub: 'Want to join the team? Sign in with Discord, pick an opening and fill in the application. It only takes a few minutes. 💜',
    login: 'Sign in with Discord',
    back: '← Back to home',
  },
} as const;

export default async function ApplicationPage() {
  const lang = await getLocale();
  const t = T[lang];
  const session = await auth();

  if (!session?.discordId) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden px-5 py-20">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
        <div className="pointer-events-none absolute left-1/2 top-16 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-600/25 blur-[130px]" aria-hidden />
        <Reveal className="w-full max-w-md text-center">
          <div className="card">
            <div className="mx-auto -mt-24 h-36 w-36 animate-float drop-shadow-[0_0_25px_rgba(139,92,246,0.45)]">
              <PogCat className="h-full w-full" />
            </div>
            <h1 className="mt-3 text-2xl font-bold text-white">📋 {t.loginTitle}</h1>
            <p className="mt-2 text-sm text-slate-400">{t.loginSub}</p>
            <div className="mt-7">
              <SignInButton className="btn w-full gap-2.5 bg-[#5865F2] text-white hover:bg-[#4752c4]" label={t.login} callbackUrl="/application" />
            </div>
          </div>
          <div className="mt-6 flex items-center justify-center gap-4">
            <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-white">{t.back}</Link>
            <LangSwitch lang={lang} />
            <ThemeToggle />
          </div>
        </Reveal>
      </main>
    );
  }

  const forms = (await getAppForms()).filter((f) => f.open);
  // Stav mé poslední přihlášky u každého náboru
  const mySubs: Record<string, { status: AppStatus; createdAt: number }> = {};
  await Promise.all(
    forms.map(async (f) => {
      const subs = await getAppSubmissions(f.id);
      const mine = subs.filter((s) => s.userId === session.discordId).sort((a, b) => b.createdAt - a.createdAt)[0];
      if (mine) mySubs[f.id] = { status: mine.status, createdAt: mine.createdAt };
    })
  );

  return (
    <main className="application-page relative min-h-screen overflow-hidden px-5 py-8">
      <ApplicationClient
        lang={lang}
        forms={forms}
        mySubs={mySubs}
        userName={session.user?.name ?? 'ty'}
        userAvatar={typeof session.user?.image === 'string' ? session.user.image : null}
      />
    </main>
  );
}
