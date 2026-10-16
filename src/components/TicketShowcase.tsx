'use client';
import {useState} from 'react';
import {motion,AnimatePresence,useReducedMotion} from 'motion/react';
import {PogCatPeek} from './PogCat';
import {IconTicket,IconCheck,IconUsers} from './icons';
import type {Locale} from '@/lib/i18n';
export function TicketShowcase({lang}:{lang:Locale}){
 const cs=lang==='cs',reduce=useReducedMotion();const [step,setStep]=useState(0);
 const steps=cs?['Otevři ticket','Předej ho týmu','Měj vše po ruce']:['Open a ticket','Let your team take over','Keep the context'];
 const texts=cs?['Správný formulář. Správná kategorie. Soukromý prostor pro každý dotaz.','Podpora převezme ticket a všichni hned vědí, kdo se mu věnuje.','Autor, řešitel i stáří ticketu přes /ticketinfo. Přepis konverzace při uzavření.']:['The right form, the right category. A private space for every question.','Support claims the ticket so everyone knows who is handling it.','View the author, assignee and age with /ticketinfo. Save a transcript on close.'];
 const icons=[IconTicket,IconUsers,IconCheck];const Icon=icons[step];
 return <section className="container-page ticket-story" aria-labelledby="ticket-story-title">
  <div className="ticket-story-copy"><span className="story-eyebrow">POGXYZ / SUPPORT</span><h2 id="ticket-story-title">{cs?'Každý dotaz má svoje místo.':'Every question has a place.'}</h2><p>{cs?'Od prvního „ahoj“ po vyřešený problém. Podpora, ve které se vyznáš.':'From the first hello to a solved problem. Support that makes sense.'}</p>
  <div className="story-tabs" role="tablist" aria-label={cs?'Ukázka ticketu':'Ticket demo'}>{steps.map((s,i)=><button key={s} id={'story-tab-'+i} role="tab" aria-selected={step===i} aria-controls="story-panel" onClick={()=>setStep(i)} tabIndex={step===i?0:-1} onKeyDown={e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;setStep(n);document.getElementById('story-tab-'+n)?.focus();}}}><span>0{i+1}</span>{s}</button>)}</div>
  </div><div className="ticket-stage"><div className="story-cat"><PogCatPeek wave/></div><div className="ticket-demo"><div className="demo-top"><span># ticket-podpora</span><span>{cs?'Interaktivní ukázka':'Interactive demo'}</span></div><div id="story-panel" role="tabpanel" aria-labelledby={'story-tab-'+step}><AnimatePresence mode="wait"><motion.div key={step} initial={reduce?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:reduce?0:.18}} className="demo-body"><Icon width={32} height={32}/><h3>{steps[step]}</h3><p>{texts[step]}</p><div className="demo-command">{['/openticket',cs?'Převzít ticket':'Claim ticket','/ticketinfo'][step]}</div></motion.div></AnimatePresence></div><div className="demo-bottom"><span className="story-dot"/>{cs?'Méně chaosu. Více vyřešených věcí.':'Less clutter. More answers.'}</div></div></div>
 </section>;
}
