import { DiscordIdentity } from '@/components/DiscordIdentity';
import { MaintenanceBanner } from '@/components/MaintenanceBanner';
import { DashboardArrival } from '@/components/DashboardArrival';
import { LocalClock } from '@/components/LocalClock';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getManageableGuilds } from '@/lib/access';
import { getBotInfo } from '@/lib/discord';
import { SignOutButton } from '@/components/AuthButtons';
import { DiscordLogin } from '@/components/DiscordLogin';
import { getBotGuildIds } from '@/lib/redis';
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
    const serverCount = (await getBotGuildIds()).length;
    return <DiscordLogin lang={lang} botAvatar={bot?.avatar} variant="dashboard" callbackUrl="/dashboard" serverCount={serverCount} />;
  }

  const { withBot, withoutBot } = data;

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
        </Reveal>

        <ServerPicker
          lang={lang}
          botInvite={site.botInvite}
          withBot={withBot.map((g) => ({ id: g.id, name: g.name, icon: g.icon, members: g.approximate_member_count ?? null, owner: !!g.owner }))}
          withoutBot={withoutBot.map((g) => ({ id: g.id, name: g.name, icon: g.icon, owner: !!g.owner }))}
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
