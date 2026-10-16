'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PogCatPeek } from './PogCat';
import { IconX } from './icons';
import type { Locale } from '@/lib/i18n';

const tips = {
 cs: ['Modul najdeš rychleji přes hledání. Na počítači stačí Ctrl K nebo ⌘ K.', 'Před odchodem z nastavení potvrď změny tlačítkem Uložit. Lišta ti ukáže, co ještě čeká.', 'Moderační log nasměruj do soukromého kanálu, ke kterému má přístup tvůj tým.', 'U uvítací zprávy zkontroluj náhled. Hned uvidíš, jak přivítáš nové členy.', 'Dlouhé sekce nastavení můžeš sbalit šipkou v jejich záhlaví.', 'Pro podporu si nastav samostatnou roli a kategorii ticketů. Dotazy zůstanou přehledně na jednom místě.'],
 en: ['Find a module faster with search. On desktop, press Ctrl K or ⌘ K.', 'Before leaving settings, confirm your changes with Save. The save bar shows what is still pending.', 'Send moderation logs to a private channel that your team can access.', 'Check the welcome message preview to see how new members will be greeted.', 'Collapse long settings sections using the arrow in their heading.', 'Set a dedicated support role and ticket category to keep member requests organized.'],
};
export function DashboardTips({ lang }: { lang: Locale }) {
 const [index,setIndex]=useState<number|null>(null);
 const [muted,setMuted]=useState(false);
 const reduced=useReducedMotion();
 useEffect(()=>{
  if(muted)return;
  try { if(sessionStorage.getItem('pog-tips-muted')==='1'){setMuted(true);return;} } catch {}
  let next=0; let hide:ReturnType<typeof setTimeout>;
  const interval=setInterval(()=>{
   if(document.visibilityState!=='visible')return;
   setIndex(next++); clearTimeout(hide); hide=setTimeout(()=>setIndex(null),14000);
  },60000);
  const hidden=()=>{if(document.visibilityState!=='visible')setIndex(null);};
  document.addEventListener('visibilitychange',hidden);
  return ()=>{clearInterval(interval);clearTimeout(hide);document.removeEventListener('visibilitychange',hidden);};
 },[muted]);
 const mute=()=>{setMuted(true);setIndex(null);try{sessionStorage.setItem('pog-tips-muted','1');}catch{}};
 return <AnimatePresence>{index!==null&&!muted&&<motion.aside key={index} className={`dashboard-cat-tip tip-position-${index%3}`} initial={{opacity:0,y:reduced?0:35}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduced?0:20}} transition={{duration:.35}} aria-label={lang==='cs'?'Tip od Pogxyz':'Tip from Pogxyz'}>
  <div className="cat-speech"><div className="cat-speech-heading"><strong>{lang==='cs'?'Tip od Pogxyz':'A tip from Pogxyz'}</strong><button type="button" aria-label={lang==='cs'?'Zavřít tip':'Dismiss tip'} onClick={()=>setIndex(null)}><IconX width={16} height={16}/></button></div><p role="status">{tips[lang][index%tips[lang].length]}</p><button type="button" className="mute-cat-tips" onClick={mute}>{lang==='cs'?'Skrýt tipy pro tuto návštěvu':'Hide tips for this session'}</button></div>
  <div className="tip-cat" aria-hidden><PogCatPeek wave className="w-full h-full"/></div>
 </motion.aside>}</AnimatePresence>;
}
