'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { PogCatPeek } from './PogCat';
export function DashboardArrival({children,lang}:{children:ReactNode;lang:'cs'|'en'}) {
 const [ready,setReady]=useState(false);
 const reduce=useReducedMotion();
 useEffect(()=>{
  if(reduce){setReady(true);return;}
  const timer=setTimeout(()=>setReady(true),1100);
  return ()=>clearTimeout(timer);
 },[reduce]);
 return <div className="dashboard-arrival">{!ready&&<div className="arrival-intro" role="status"><PogCatPeek wave className="arrival-cat"/><strong>{lang==='cs'?'Tvůj další skvělý server začíná tady.':'Your next great community starts here.'}</strong><span className="arrival-progress"/><button type="button" onClick={()=>setReady(true)}>{lang==='cs'?'Přejít na servery':'Continue to servers'}</button></div>}<motion.div initial={false} animate={{opacity:ready?1:0,y:ready||reduce?0:12}} style={{visibility:ready?'visible':'hidden'}} transition={{duration:reduce?0:.3}}>{children}</motion.div></div>;
}
