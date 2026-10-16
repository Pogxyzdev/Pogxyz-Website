import { getStaffJournal } from '@/lib/staff-journal';
import { getMaintenanceNotice } from '@/lib/maintenance-store';
import { MaintenancePanel } from './MaintenancePanel';
import { GateKeeperPanel } from './GateKeeperPanel';
import { getGateCredentials, getGateRoles } from '@/lib/gate-store';
import { StaffDiagnostics } from './StaffDiagnostics';
import { StaffJournal } from './StaffJournal';
import { LocalClock } from '@/components/LocalClock';
import { CatWatermark } from '@/components/CatWatermark';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { verifyStaff, seniorStaffIds, HEAD_ADMIN_IDS } from '@/lib/staff';
import {
  getBotStatus, getBotErrors, getBlacklist, getBotGuilds,
  getAppForms, getAppSubmissions, getAppsNotify, getAppsBoard, getSeasonalAvailability, getEaChannel, type AppSubmission,
} from '@/lib/redis';
import { getBotInfo } from '@/lib/discord';
import { getLocale } from '@/lib/i18n-server';
import { SignInButton, SignOutButton } from '@/components/AuthButtons';
import { Reveal } from '@/components/Reveal';
import { LangSwitch } from '@/components/LangSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PogCat } from '@/components/PogCat';
import { StaffPanel } from './StaffPanel';
import { StaffShell } from './StaffShell';
import { ApplicationsAdmin } from './ApplicationsAdmin';

export const metadata: Metadata = { title: 'Staff — Pogxyz', robots: { index: false } };
export const dynamic = 'force-dynamic';

const T = {
  cs: {
    title: 'Velín Pogxyz', sub: 'Přehled provozu, řešení chyb a správa týmu. Všechno důležité pro hladký chod Pogxyz.',
    loginSub: 'Tohle je zóna jen pro posádku. Přihlas se přes Discord a my ověříme, že patříš do staff týmu Pogxyz.',
    login: 'Přihlásit se přes Discord', back: '← Zpět na úvod',
    denied: 'Přístup zamítnut', deniedSub: 'Tvůj Discord účet není na seznamu staff týmu Pogxyz. Pokud to je omyl, ozvi se majiteli bota.',
    signout: 'Odhlásit se', hello: 'Vítej ve velínu,',
  },
  en: {
    title: 'Pogxyz Control Room', sub: 'Monitor operations, resolve errors and manage your team. Everything you need to keep Pogxyz running smoothly.',
    loginSub: 'Crew members only. Sign in with Discord and we will verify you belong to the Pogxyz staff team.',
    login: 'Sign in with Discord', back: '← Back to home',
    denied: 'Access denied', deniedSub: 'Your Discord account is not on the Pogxyz staff list. If this is a mistake, contact the bot owner.',
    signout: 'Sign out', hello: 'Welcome to the control room,',
  },
} as const;

export default async function StaffPage() {
  const lang = await getLocale();
  const t = T[lang];
  const check = await verifyStaff();
  const bot = await getBotInfo().catch(() => null);

  if (!check.ok) {
    const forbidden = check.reason === 'forbidden';
    return (
      <main className="staff-login dashboard-login relative grid min-h-screen place-items-center overflow-hidden px-5 py-20">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
        <div className="pointer-events-none absolute left-1/2 top-16 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-red-500/15 blur-[130px]" aria-hidden />
        <Reveal className="w-full max-w-md text-center">
          <Link href="/" className="mb-8 inline-flex items-center gap-2.5">
            {bot?.avatar ? (
              <Image src={bot.avatar} alt="Pogxyz" width={32} height={32} className="h-8 w-8 rounded-lg shadow-glow-sm" unoptimized />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 font-bold text-white">P</span>
            )}
            <span className="text-lg font-bold text-white">Pogxyz Staff</span>
          </Link>
          <div className="card">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-500/15 text-3xl ring-1 ring-red-400/25">
              {forbidden ? '⛔' : '🛡️'}
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">{forbidden ? t.denied : t.title}</h1>
            <p className="mt-2 text-sm text-slate-400">{forbidden ? t.deniedSub : t.loginSub}</p>
            <div className="mt-7">
              {forbidden ? <SignOutButton label={t.signout} /> : <SignInButton className="btn w-full gap-2.5 bg-[#5865F2] text-white hover:bg-[#4752c4]" label={t.login} callbackUrl="/staff" />}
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

  const [status, errors, blacklist, botGuilds, seasonalAvailability] = await Promise.all([
    getBotStatus(),
    getBotErrors(),
    getBlacklist(),
    getBotGuilds(),
    getSeasonalAvailability(),
  ]);
  const journal = await getStaffJournal().catch(()=>null);
  const maintenanceNotice = await getMaintenanceNotice().catch(() => null);
  const eaChannel = await getEaChannel();
  const today = new Date().toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // Nábory (applications) + přihlášky + nastavení notifikací
  const appForms = await getAppForms();
  const subsByForm: Record<string, AppSubmission[]> = {};
  await Promise.all(
    appForms.map(async (f) => {
      subsByForm[f.id] = await getAppSubmissions(f.id);
    })
  );
  const appsNotify = await getAppsNotify();
  const appsBoard = await getAppsBoard();

  // Vrátný: vydané přístupy (bez otisků hesel) + role publikované vrátným botem.
  // Při výpadku databáze nezobrazujeme „prázdný seznam“, ale předáme panelu chybový stav.
  const [gateCredsRaw, gateRoles] = await Promise.all([
    getGateCredentials().catch(() => null),
    getGateRoles().catch(() => null),
  ]);
  const gateCreds = (gateCredsRaw ?? []).map((c) => ({ id: c.id, name: c.name, roles: c.roles, createdAt: c.createdAt, createdBy: c.createdBy }));
  const isSenior = seniorStaffIds().includes(check.discordId);
  const isHeadAdmin = HEAD_ADMIN_IDS.some((id) => id === check.discordId);
  const pendingApps = Object.values(subsByForm).flat().filter((s) => s.status === 'pending').length;

  return (
    <main className="staff-workspace relative min-h-screen overflow-hidden px-5 py-10" data-surface="dash">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
      <div className="pointer-events-none absolute -left-32 top-24 -z-10 h-96 w-96 rounded-full bg-brand-600/25 blur-[130px] blob-anim" aria-hidden />
      <div className="pointer-events-none absolute -right-32 bottom-24 -z-10 h-96 w-96 rounded-full bg-fuchsia-600/15 blur-[130px] blob-anim-slow" aria-hidden />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px] blob-anim" aria-hidden />

      <CatWatermark fixed/><div className="container-page relative">
        <header className="staff-topbar flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            {bot?.avatar ? (
              <Image src={bot.avatar} alt="Pogxyz" width={36} height={36} className="h-9 w-9 rounded-xl shadow-glow-sm" unoptimized />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 font-bold text-white">P</span>
            )}
            <span className="text-lg font-bold text-white">Pogxyz <span className="gradient-text">Staff</span></span>
          </Link>
          <div className="flex flex-wrap items-center gap-4"><LocalClock lang={lang}/>
            <LangSwitch lang={lang} />
            <ThemeToggle />
            <SignOutButton label={t.signout} />
          </div>
        </header>

        {/* Uvítací panel se jménem staffa a kočkou */}
        <Reveal className="mt-8">
          <div className="staff-welcome card relative overflow-hidden !p-0">
            <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-brand-600/25 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-fuchsia-600/15 blur-3xl" aria-hidden />
            <div className="relative flex flex-wrap items-center gap-6 p-6 sm:p-8">
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-200">
                  {lang === 'cs' ? 'Staff tým' : 'Staff team'}
                </span>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {t.hello} <span className="gradient-text">{check.name ?? 'staff'}</span>!
                </h1>
                <p className="mt-2 max-w-xl text-sm text-slate-400 sm:text-base">{t.sub}</p>
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs capitalize text-slate-400">
                  📅 {today}
                </p>
              </div>
              <div className="staff-welcome-cat hidden w-36 shrink-0 sm:block md:w-44" aria-hidden>
                <PogCat className="w-full" />
              </div>
            </div>
          </div>
        </Reveal>

        <div className="mt-10">
          <StaffShell
            maintenance={<MaintenancePanel initial={maintenanceNotice} lang={lang} canManage={isSenior} />}
            lang={lang}
            pendingCount={pendingApps}
            journal={<><StaffDiagnostics guilds={botGuilds} lang={lang}/><StaffJournal entries={journal??[]} unavailable={journal===null} lang={lang}/></>}
            overview={
              <StaffPanel
                canClearErrors={HEAD_ADMIN_IDS.some(id=>id===check.discordId)}
                lang={lang}
                status={status}
                errors={errors}
                blacklist={blacklist}
                botGuilds={botGuilds}
                mainBot={{ name: bot?.username ?? 'PogXyz', avatar: bot?.avatar ?? null }}
                seasonalAvailability={seasonalAvailability}
                eaChannelId={eaChannel.channelId}
              />
            }
            applications={
              <ApplicationsAdmin lang={lang} forms={appForms} subsByForm={subsByForm} notifyChannelId={appsNotify.channelId} boardChannelId={appsBoard.channelId} isSenior={isSenior} viewerId={check.discordId} />
            }
            gate={
              isHeadAdmin
                ? <GateKeeperPanel lang={lang} credentials={gateCreds} roles={gateRoles ?? []} unavailable={gateCredsRaw === null} rolesUnavailable={gateRoles === null} />
                : null
            }
          />
        </div>
      </div>
    </main>
  );
}
