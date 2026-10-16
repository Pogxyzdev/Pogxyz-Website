'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {clearBotErrors} from './error-actions';
export function ErrorLogTools({bot,canClear,lang}:{bot:'main'|'events';canClear:boolean;lang:'cs'|'en'}){
 const cs=lang==='cs',router=useRouter();const [confirm,set]=useState(false),[pending,start]=useTransition(),[message,msg]=useState('');
 return <div className="my-4 flex flex-wrap items-center gap-3"><p className="mr-auto text-sm text-slate-400">{cs?'Historie posledních 30 dnů, nejvýše 50 chyb.':'Last 30 days, up to 50 errors.'}</p>{canClear&&(confirm?<><span>{cs?'Vymazat log tohoto bota?':'Clear this bot’s log?'}</span><button disabled={pending} className="btn-ghost" onClick={()=>start(async()=>{const r=await clearBotErrors(bot);msg(r.message);if(r.ok){set(false);router.refresh();}})}>{pending?'…':cs?'Ano, vymazat':'Yes, clear'}</button><button disabled={pending} className="btn-ghost" onClick={()=>set(false)}>{cs?'Zrušit':'Cancel'}</button></>:<button className="btn-ghost" onClick={()=>set(true)}>{cs?'Vymazat log':'Clear log'}</button>)}<p role="status" className="w-full text-sm">{message}</p></div>;
}
