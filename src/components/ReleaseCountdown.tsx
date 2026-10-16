'use client';
import {useEffect,useState} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {PogCatPeek} from './PogCat';
import {releaseCountdown} from '@/lib/release-countdown';
import type {Locale} from '@/lib/i18n';
export function ReleaseCountdown({lang}:{lang:Locale}){
 const cs=lang==='cs',reduced=useReducedMotion(),[now,setNow]=useState<number|null>(null),[paused,setPaused]=useState(false);
 useEffect(()=>{const update=()=>setNow(Date.now());update();const timer=setInterval(update,1000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);};},[]);
 const time=now===null?null:releaseCountdown(now),still=paused||!!reduced;
 const units=[{key:'days',label:cs?'DNY':'DAYS'},{key:'hours',label:cs?'HODINY':'HOURS'},{key:'minutes',label:cs?'MINUTY':'MINUTES'}] as const;
 return <section className="release-section container-page" aria-labelledby="release-heading"><div className="release-card" data-paused={still}>
 <div className="release-orbit orbit-one" aria-hidden="true"/><div className="release-orbit orbit-two" aria-hidden="true"/>
 <span className="release-spark spark-one" aria-hidden="true">✦</span><span className="release-spark spark-two" aria-hidden="true">✧</span>
 <div className="release-cat cat-left" aria-hidden="true"><span className="cat-bubble">{cs?'Už se to blíží.':'Almost there.'}</span><div className="release-cat-head"><PogCatPeek/></div><div className="cat-ledge"/></div>
 <div className="release-content"><p className="release-kicker"><span/>{cs?'DALŠÍ KAPITOLA ZAČÍNÁ':'THE NEXT CHAPTER BEGINS'}</p><h2 id="release-heading">Pogxyz <span>Version 1.0</span></h2>
 <p className="release-date"><time dateTime="2026-09-25T18:00:00+02:00">{cs?'PÁTEK 25. 9. 2026 · 18:00':'FRIDAY 25 SEP 2026 · 18:00'}</time><span>{cs?'ČESKÝ ČAS':'PRAGUE TIME'} · UTC+2</span></p>
 <div className="release-clock" role="timer" aria-label={cs?'Odpočet do verze 1.0':'Countdown to version 1.0'} aria-live="off">{units.map((unit,index)=><div className="release-clock-part" key={unit.key}>{index>0&&<span className="release-colon" aria-hidden="true">:</span>}<div className="release-unit"><div className="release-digit"><AnimatePresence initial={false} mode="popLayout"><motion.span key={time?time[unit.key]:'loading'} initial={still?false:{opacity:0,y:12,rotateX:-25}} animate={{opacity:1,y:0,rotateX:0}} exit={still?{opacity:1}:{opacity:0,y:-12,rotateX:25}} transition={{duration:still?0:.28}}>{time?String(time[unit.key]).padStart(2,'0'):'––'}</motion.span></AnimatePresence></div><span className="release-label">{unit.label}</span></div></div>)}</div>
 <p className="release-note" role="status">{time?.finished?(cs?'Odpočet skončil. Nová kapitola je tady.':'The countdown is over. A new chapter begins.'):(cs?'Odpočítáváme společně. Do poslední minuty.':'Counting down together. To the very last minute.')}</p></div>
 <div className="release-cat cat-right" aria-hidden="true"><span className="cat-bubble">{cs?'Já jsem připravený!':"I'm ready!"}</span><div className="release-cat-head"><PogCatPeek/></div><div className="cat-ledge"/></div>
 {!reduced&&<button className="release-motion" type="button" onClick={()=>setPaused(!paused)} aria-pressed={paused} aria-label={paused?(cs?'Spustit animace':'Resume animations'):(cs?'Pozastavit animace':'Pause animations')} title={paused?(cs?'Spustit animace':'Resume animations'):(cs?'Pozastavit animace':'Pause animations')}>{paused?'▷':'Ⅱ'}</button>}
 </div></section>;
}