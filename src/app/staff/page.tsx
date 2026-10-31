import { getStaffJournal } from '@/lib/staff-journal';
import { getMaintenanceNotice } from '@/lib/maintenance-store';
import { MaintenancePanel } from './MaintenancePanel';
import { GateKeeperPanel } from './GateKeeperPanel';
import { getGateCredentials, getGateRoles } from '@/lib/gate-store';
import { StaffDiagnostics } from './StaffDiagnostics';
import { StaffJournal } from './StaffJournal';
import type { Metadata } from 'next';
import { verifyStaff, seniorStaffIds, HEAD_ADMIN_IDS } from '@/lib/staff';
import { auth } from '@/auth';
import { DiscordLogin } from '@/components/DiscordLogin';
import {
  getBotStatus, getBotErrors, getBlacklist, getBotGuilds,
  getAppForms, getAppSubmissions, getAppsNotify, getAppsBoard, getSeasonalAvailability, getEaChannel, type AppSubmission,
} from '@/lib/redis';
import { getBotInfo } from '@/lib/discord';
import { getLocale } from '@/lib/i18n-server';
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
    return <DiscordLogin lang={lang} botAvatar={bot?.avatar} variant="staff" callbackUrl="/staff" forbidden={check.reason === 'forbidden'} />;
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

  const session = await auth();
  const role = isHeadAdmin ? 'head' : isSenior ? 'senior' : 'staff';
  const errors24h = errors.filter((e) => Date.now() - Date.parse(e.t) < 86_400_000).length;

  return (
    <main className="staff-workspace" data-surface="dash">
      <StaffShell
        lang={lang}
        identity={{ name: check.name ?? 'staff', image: session?.user?.image ?? null, role }}
        bot={{ name: bot?.username ?? 'Pogxyz', avatar: bot?.avatar ?? null }}
        pendingCount={pendingApps}
        home={{
          status,
          errors,
          errors24h,
          guildCount: botGuilds.length,
          blacklistCount: blacklist.length,
          maintenanceActive: !!maintenanceNotice?.active,
          journal: (journal ?? []).slice(0, 6),
        }}
        maintenance={<MaintenancePanel initial={maintenanceNotice} lang={lang} canManage={isSenior} />}
        journal={<><StaffDiagnostics guilds={botGuilds} lang={lang}/><StaffJournal entries={journal??[]} unavailable={journal===null} lang={lang}/></>}
        ops={
          <StaffPanel
            canClearErrors={isHeadAdmin}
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
    </main>
  );
}
