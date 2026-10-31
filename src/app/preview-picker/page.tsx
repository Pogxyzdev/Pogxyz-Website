import { notFound } from 'next/navigation';
import { ServerPicker } from '../dashboard/ServerPicker';
import { DiscordLogin } from '@/components/DiscordLogin';
import '../dashboard/server-picker.css';

// Lokální designový náhled výběru serverů a přihlášení — na produkci neexistuje.
export default async function PreviewPickerPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const { view } = await searchParams;
  if (view === 'login') return <DiscordLogin lang="cs" botAvatar="/pogxyz-logo.png" serverCount={148} />;
  if (view === 'staff-login') return <DiscordLogin lang="cs" botAvatar="/pogxyz-logo.png" variant="staff" />;
  const ready = [
    { id: '1100000000000000001', name: 'Pogxyz Community', icon: null, members: 1284, owner: true },
    { id: '1100000000000000002', name: 'Herní doupě', icon: null, members: 412, owner: false },
    { id: '1100000000000000003', name: 'Minecraft CZ/SK — survival & kreativ', icon: null, members: 9150, owner: false },
  ];
  const invite = [
    { id: '1100000000000000004', name: 'Kamarádi', icon: null, owner: true },
    { id: '1100000000000000005', name: 'Testovací server', icon: null, owner: true },
  ];
  return (
    <main className="picker-page relative overflow-hidden px-5 py-6" data-surface="dash">
      <div className="container-page">
        <div className="picker-intro">
          <div>
            <span className="picker-eyebrow">Pogxyz / Dashboard</span>
            <h1>Vyber server, který chceš spravovat.</h1>
            <p>Otevři nastavení serveru, kde už Pogxyz funguje. Na ostatní ho můžeš rovnou pozvat.</p>
          </div>
        </div>
        <ServerPicker lang="cs" botInvite="https://discord.com/oauth2/authorize?client_id=1&scope=bot" withBot={ready} withoutBot={invite} />
      </div>
    </main>
  );
}
