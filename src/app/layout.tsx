import {getLocale} from '@/lib/i18n-server';
import {LocaleProvider} from '@/components/LocaleProvider';
import {headers} from 'next/headers';
import {SystemGuard} from '@/components/SystemGuard';
import type { Metadata, Viewport } from 'next';
import { Inter, Bricolage_Grotesque, Unbounded, JetBrains_Mono } from 'next/font/google';
import { getBotInfo } from '@/lib/discord';
import { TurnstileGate } from '@/components/TurnstileGate';
import { ChristmasAtmosphere } from '@/components/ChristmasAtmosphere';
import { SkyBackdrop } from '@/components/SkyBackdrop';
import { Toaster } from '@/components/Toaster';
import './globals.css';
import './maintenance.css';
import './menus.css';
import './brand.css';
import './interaction.css';
import './workspace.css';
import './polish.css';
import './resources.css';
import './staff-upgrade.css';
import './ticket-story.css';
import './early-polish.css';
import './community-upgrade.css';
import './ui-refinement.css';
import './music-preview.css';
import './loaders.css';
import './login.css';
import './christmas.css';
import { MotionProvider } from '@/components/MotionProvider';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' });
// Display font s charakterem (nadpisy) — nahradil generičtější Space Grotesk.
const grotesk = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-display', display: 'swap' });
// Brand font jen pro wordmark „PogXyz" (intro, logo momenty).
const brand = Unbounded({ subsets: ['latin', 'latin-ext'], weight: ['500', '700', '900'], variable: '--font-brand', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-mono', display: 'swap' });

// Favicon = skutečné logo bota (avatar z Discordu); fallback na statické SVG.
export async function generateMetadata(): Promise<Metadata> {
  const bot = await getBotInfo().catch(() => null);
  const en=(await getLocale())==='en';
  return {
    title: en ? 'Pogxyz — multipurpose Discord bot' : 'Pogxyz — multifunkční Discord bot',
    description:
      en ? 'Pogxyz brings moderation, tickets and server management to Discord, with an easy-to-use dashboard.' : 'Pogxyz je moderní a bezpečný Discord bot pro moderaci, tickety a správu serveru. Snadné ovládání přes přehledný dashboard.',
    keywords: en ? ['Discord bot','moderation','tickets','Pogxyz','server management'] : ['Discord bot', 'moderace', 'tickety', 'Pogxyz', 'správa serveru'],
    openGraph: {
      title: en ? 'Pogxyz — multipurpose Discord bot' : 'Pogxyz — multifunkční Discord bot',
      description: en ? 'Moderation, tickets and protection for your Discord server.' : 'Moderace, tickety a maximální bezpečnost pro tvůj Discord server.',
      type: 'website',
      locale: en ? 'en_GB' : 'cs_CZ',
      images: [bot?.avatar ?? '/pogxyz-logo.png'],
    },
    icons: {
      icon: bot?.avatar ?? '/pogxyz-logo.png',
      shortcut: bot?.avatar ?? '/pogxyz-logo.png',
      apple: bot?.avatar ?? '/pogxyz-logo.png',
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#102923',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang=await getLocale();
  const nonce=(await headers()).get('x-nonce')??undefined;
  return (
    <html lang={lang} className={`${inter.variable} ${grotesk.variable} ${brand.variable} ${mono.variable} christmas`} suppressHydrationWarning>
      <head>
        {/* Anti-flash: téma nastavíme dřív, než se stránka vykreslí (statický skript bez vstupu). */}
        <script nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('pog_theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}`,
          }}
        />
      </head>
      <body><LocaleProvider lang={lang}><MotionProvider>
        <SkyBackdrop />
        {children}
        <ChristmasAtmosphere />
        <TurnstileGate /><SystemGuard />
        <Toaster />
      </MotionProvider></LocaleProvider></body>
    </html>
  );
}
