import {MaintenanceBanner} from '@/components/MaintenanceBanner';
import {auth} from '@/auth';
import { TicketShowcase } from '@/components/TicketShowcase';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { SmoothScroll } from '@/components/SmoothScroll';
import { Features } from '@/components/Features';
import { Commands } from '@/components/Commands';
import { Why } from '@/components/Why';
import { Pricing } from '@/components/Pricing';
import { CTA } from '@/components/CTA';
import { Footer } from '@/components/Footer';
import { getBotInfo, getBotCommands } from '@/lib/discord';
import { getLocale } from '@/lib/i18n-server';
import './landing-v11.css';
import './halloween-greeting.css';
import { HalloweenGreeting } from '@/components/HalloweenGreeting';

// Kvůli cookie s jazykem se stránka renderuje dynamicky.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const lang = await getLocale();
  const [bot, commands, session] = await Promise.all([getBotInfo(), getBotCommands(lang), auth()]);

  return (
    <div className="landing-shell">

      <SmoothScroll />
      <Navbar user={session?.user?{name:session.user.name,image:session.user.image}:null} botAvatar={bot?.avatar ?? null} botName={bot?.username ?? null} lang={lang} />
      <main className="pog-landing">
        <div className="maintenance-placement-host container-page"><MaintenanceBanner /></div>
        <Hero botAvatar={bot?.avatar ?? null} commandCount={commands.length} lang={lang} />
        <HalloweenGreeting lang={lang} />

        <Features lang={lang} />
        <TicketShowcase lang={lang} />
        <Commands commands={commands} lang={lang} />
        <Why lang={lang} />
        <Pricing lang={lang} />
        <CTA lang={lang} />
      </main>
      <Footer />
    </div>
  );
}
