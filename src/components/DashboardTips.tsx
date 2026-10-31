'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PogCatPeek } from './PogCat';
import type { Locale } from '@/lib/i18n';

const tips = {
 cs: ['Modul najdeš rychleji přes hledání. Na počítači stačí Ctrl K nebo ⌘ K.', 'Před odchodem z nastavení potvrď změny tlačítkem Uložit. Lišta ti ukáže, co ještě čeká.', 'Moderační log nasměruj do soukromého kanálu, ke kterému má přístup tvůj tým.', 'U uvítací zprávy zkontroluj náhled. Hned uvidíš, jak přivítáš nové členy.', 'Dlouhé sekce nastavení můžeš sbalit šipkou v jejich záhlaví.', 'Pro podporu si nastav samostatnou roli a kategorii ticketů. Dotazy zůstanou přehledně na jednom místě.'],
 en: ['Find a module faster with search. On desktop, press Ctrl K or ⌘ K.', 'Before leaving settings, confirm your changes with Save. The save bar shows what is still pending.', 'Send moderation logs to a private channel that your team can access.', 'Check the welcome message preview to see how new members will be greeted.', 'Collapse long settings sections using the arrow in their heading.', 'Set a dedicated support role and ticket category to keep member requests organized.'],
};

/** Kočka, která občas vykoukne z rohu s krátkým tipem. Žádný rámeček — jen kočka a bublina. */
export function DashboardTips({ lang }: { lang: Locale }) {
 const [index, setIndex] = useState<number | null>(null);
 const [muted, setMuted] = useState(false);
 const reduced = useReducedMotion();
 useEffect(() => {
  if (muted) return;
  try { if (sessionStorage.getItem('pog-tips-muted') === '1') { setMuted(true); return; } } catch {}
  let next = 0; let hide: ReturnType<typeof setTimeout>;
  const interval = setInterval(() => {
   if (document.visibilityState !== 'visible') return;
   setIndex(next++); clearTimeout(hide); hide = setTimeout(() => setIndex(null), 12000);
  }, 60000);
  const hidden = () => { if (document.visibilityState !== 'visible') setIndex(null); };
  document.addEventListener('visibilitychange', hidden);
  return () => { clearInterval(interval); clearTimeout(hide); document.removeEventListener('visibilitychange', hidden); };
 }, [muted]);
 const mute = () => { setMuted(true); setIndex(null); try { sessionStorage.setItem('pog-tips-muted', '1'); } catch {} };
 const cs = lang === 'cs';
 return <AnimatePresence>{index !== null && !muted && (
  <motion.aside key={index} className="cat-tip" aria-label={cs ? 'Tip od Pogxyz' : 'Tip from Pogxyz'}
   initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
   <motion.button type="button" className="cat-tip-bubble" onClick={() => setIndex(null)} title={cs ? 'Kliknutím tip schováš' : 'Click to dismiss'}
    initial={{ opacity: 0, scale: reduced ? 1 : 0.9, y: reduced ? 0 : 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: reduced ? 1 : 0.95 }}
    transition={{ delay: reduced ? 0 : 0.35, type: 'spring', duration: 0.35, bounce: 0.25 }} style={{ transformOrigin: 'bottom right' }}>
    <span role="status">{tips[lang][index % tips[lang].length]}</span>
   </motion.button>
   <button type="button" className="cat-tip-mute" onClick={mute} aria-label={cs ? 'Schovat tipy pro tuto návštěvu' : 'Hide tips for this session'} title={cs ? 'Schovat tipy pro tuto návštěvu' : 'Hide tips for this session'}>×</button>
   <motion.button type="button" className="cat-tip-cat" onClick={() => setIndex(null)} aria-label={cs ? 'Schovat tip' : 'Dismiss tip'}
    initial={{ y: reduced ? 0 : '100%' }} animate={{ y: 0 }} exit={{ y: reduced ? 0 : '100%' }} transition={{ type: 'spring', duration: 0.5, bounce: 0.22 }}>
    <PogCatPeek wave className="h-full w-full" />
   </motion.button>
  </motion.aside>
 )}</AnimatePresence>;
}
