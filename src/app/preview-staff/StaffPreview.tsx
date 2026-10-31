'use client';

import { StaffShell } from '../staff/StaffShell';
import { StaffPanel } from '../staff/StaffPanel';
import { MaintenancePanel } from '../staff/MaintenancePanel';
import { StaffJournal } from '../staff/StaffJournal';
import { ApplicationsAdmin } from '../staff/ApplicationsAdmin';

const now = Date.now();
const status = { ts: now - 8_000, up: 3 * 86400 + 5 * 3600 + 1200, guilds: 148, ping: 87, mem: 214, cmds: 61, maintenance: false };
const errors = [
  { t: new Date(now - 40 * 60_000).toISOString(), m: 'DiscordAPIError[50013]: Missing Permissions (guild 1234567890123456789, channel welcome)' },
  { t: new Date(now - 5 * 3600_000).toISOString(), m: 'Uvítací obrázek: pozadí se nepodařilo stáhnout: HTTP 404' },
  { t: new Date(now - 30 * 3600_000).toISOString(), m: 'Pozvánky (příchod): Unknown Invite' },
];
const journal = [
  { id: '1', actorId: '1', actorName: 'Dragbloxon', action: 'Restart bota', detail: 'Nasazena verze s návrhy a pozvánkami.', at: now - 25 * 60_000 },
  { id: '2', actorId: '2', actorName: 'Kočka', action: 'Poznámka', detail: 'Server XY hlásil chybějící oprávnění pro uvítání — vyřešeno.', at: now - 3 * 3600_000 },
  { id: '3', actorId: '1', actorName: 'Dragbloxon', action: 'Blacklist', detail: 'Přidán spamový server 9876543210987654321.', at: now - 26 * 3600_000 },
];
const guilds = [
  { id: '1100000000000000001', name: 'Pogxyz Community', icon: null },
  { id: '1100000000000000002', name: 'Herní doupě', icon: null },
  { id: '1100000000000000003', name: 'Minecraft CZ/SK', icon: null },
];

export function StaffPreview() {
  return (
    <main className="staff-workspace" data-surface="dash">
      <StaffShell
        lang="cs"
        identity={{ name: 'Dragbloxon', image: null, role: 'head' }}
        bot={{ name: 'Pogxyz', avatar: '/pogxyz-logo.png' }}
        pendingCount={3}
        home={{ status, errors, errors24h: 2, guildCount: guilds.length, blacklistCount: 1, maintenanceActive: false, journal }}
        ops={<StaffPanel canClearErrors lang="cs" status={status} errors={errors} blacklist={[{ id: '9876543210987654321', name: 'Spam server' }]} botGuilds={guilds} mainBot={{ name: 'Pogxyz', avatar: '/pogxyz-logo.png' }} seasonalAvailability={{ xmas: true, easter: true, halloween: true }} eaChannelId={null} />}
        maintenance={<MaintenancePanel initial={null} lang="cs" canManage />}
        journal={<StaffJournal entries={journal} lang="cs" />}
        applications={<ApplicationsAdmin lang="cs" forms={[]} subsByForm={{}} notifyChannelId={null} boardChannelId={null} isSenior viewerId="1" />}
        gate={null}
      />
    </main>
  );
}
