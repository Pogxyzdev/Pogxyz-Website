import { DiscordIdentity } from '@/components/DiscordIdentity';
import { MaintenanceBanner } from '@/components/MaintenanceBanner';
import { DashboardArrival } from '@/components/DashboardArrival';
import { LocalClock } from '@/components/LocalClock';
import { BotAvatar } from '@/components/BotAvatar';
import { IconShieldCheck } from '@/components/icons';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getManageableGuilds } from '@/lib/access';
import { getBotInfo } from '@/lib/discord';
import { SignInButton, SignOutButton } from '@/components/AuthButtons';
import { LangSwitch } from '@/components/LangSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Reveal } from '@/components/Reveal';
import { ServerPicker } from './ServerPicker';
import { CatWatermark } from '@/components/CatWatermark';
import { site } from '@/lib/site';
import { DICT } from '@/lib/i18n';
import { getLocale } from '@/lib/i18n-server';
import './server-picker.css';

export const metadata: Metadata = { title: 'Dashboard — Pogxyz' };
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const lang = await getLocale();
  const t = DICT[lang].dash;
  const data = await getManageableGuilds();
  const bot = await getBotInfo();

  // Nepřihlášený uživatel → přihlašovací obrazovka
  if (!data) {
    return (
      <main className="dashboard-login picker-login grid min-h-screen place-items-center px-5 py-20"><header className="login-topbar"><Link href="/" className="brand-wordmark"><BotAvatar src={bot?.avatar} size={38}/><span>Pogxyz</span></Link><LocalClock lang={lang}/></header><CatWatermark fixed/>
        <Reveal className="mt-16 w-full max-w-md text-center">
          <div className="card login-card picker-login-card"><div className="login-eyebrow">POGXYZ / DASHBOARD</div>
            <div className="mx-auto mb-6 mt-7 h-24 w-24">
              <BotAvatar src={bot?.avatar} size={96} className="h-full w-full rounded-full"/>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-white">{t.loginTitle}</h1>
            <p className="mt-2 text-sm text-slate-400">{t.loginSub}</p>
            <div className="mt-7">
              <SignInButton className="btn w-full gap-2.5 bg-[#5865F2] text-white hover:bg-[#4752c4]" label={t.loginBtn} />
            </div>
          </div>
          <Link href="/" className="mt-6 inline-block text-sm text-slate-400 transition-colors hover:text-white">{t.back}</Link>
        </Reveal>
      </main>
    );
  }

  const { withBot, withoutBot } = data;
  const connectedServerLabel = lang === 'en'
    ? withBot.length === 1 ? 'server with Pogxyz' : 'servers with Pogxyz'
    : withBot.length === 1 ? 'server s Pogxyz' : withBot.length >= 2 && withBot.length <= 4 ? 'servery s Pogxyz' : 'serverů s Pogxyz';

  return (
    <main className="picker-page relative overflow-hidden px-5 py-6" data-surface="dash">
      <CatWatermark fixed />

      <header className="server-picker-topbar mx-auto flex w-full items-center justify-between gap-4 border px-5 py-3">
        <Link href="/" className="picker-brand flex items-center gap-2.5">
          <BotMark bot={bot} />
          <span className="text-lg font-bold text-white">{bot?.username ?? 'Pogxyz'}</span>
        </Link>
        <div className="picker-topbar-actions flex flex-wrap items-center justify-end"><DiscordIdentity user={{name:data.session.user?.name,image:data.session.user?.image}}/><LocalClock lang={lang}/>
          <LangSwitch lang={lang} />
          <ThemeToggle />
          <SignOutButton label={t.signout} />
        </div>
      </header>

      <DashboardArrival lang={lang}><div className="container-page">
        <MaintenanceBanner />
        <Reveal className="picker-intro">
          <div>
            <span className="picker-eyebrow">Pogxyz / Dashboard</span>
            <h1>{lang === 'cs' ? 'Vyber server, který chceš spravovat.' : 'Choose a server to manage.'}</h1>
            <p>{lang === 'cs' ? 'Otevři nastavení serveru, kde už Pogxyz funguje. Na ostatní ho můžeš rovnou pozvat.' : 'Open settings for a server that already has Pogxyz, or invite him to another one.'}</p>
          </div>
          <div className="picker-summary"><span className="picker-summary-icon"><IconShieldCheck width={20} height={20} /></span><span className="picker-summary-copy"><strong>{withBot.length}</strong><span>{connectedServerLabel}</span></span></div>
        </Reveal>

        <ServerPicker
          lang={lang}
          botInvite={site.botInvite}
          withBot={withBot.map((g) => ({ id: g.id, name: g.name, icon: g.icon, members: g.approximate_member_count ?? null }))}
          withoutBot={withoutBot.map((g) => ({ id: g.id, name: g.name, icon: g.icon }))}
        />
      </div></DashboardArrival>
    </main>
  );
}

function BotMark({ bot }: { bot: { avatar: string } | null }) {
  if (bot?.avatar) {
    return <Image src={bot.avatar} alt="Pogxyz" width={32} height={32} className="h-8 w-8 rounded-lg" unoptimized />;
  }
  return <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 font-bold text-white">P</span>;
}
