'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { IconSearch, IconPlus, IconArrowLeft, IconUsers } from './icons';
import type { Locale } from '@/lib/i18n';
export type PickerGuild = { id:string; name:string; icon:string|null; members?:number|null };
export function ServerPicker({withBot,withoutBot,botInvite,lang}:{withBot:PickerGuild[];withoutBot:PickerGuild[];botInvite:string;lang:Locale}) {
 const [query,setQuery]=useState('');
 const [filter,setFilter]=useState<'all'|'ready'|'add'>('all');
 const reduced=useReducedMotion(); const cs=lang==='cs';
 const entries=[...withBot.map(g=>({g,ready:true})),...withoutBot.map(g=>({g,ready:false}))];
 const matches=entries.filter(({g,ready})=>(filter==='all'||(filter==='ready'&&ready)||(filter==='add'&&!ready))&&(g.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())||g.id.includes(query.trim())));
 return <section className="guild-directory" aria-label={cs?'Výběr serveru':'Server directory'}><div className="directory-toolbar"><div className="directory-filters" role="group" aria-label={cs?'Filtrovat servery':'Filter servers'}>{(['all','ready','add'] as const).map((value,i)=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{(cs?['Všechny','Ke správě','Přidat bota']:['All servers','Manage','Add bot'])[i]}<span>{[entries.length,withBot.length,withoutBot.length][i]}</span></button>)}</div><label className="directory-search"><IconSearch width={19} height={19}/><input aria-label={cs?'Hledat server':'Search servers'} placeholder={cs?'Hledat podle názvu nebo ID…':'Search by name or ID…'} value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
 <p className="directory-count" role="status">{cs?`Zobrazené servery: ${matches.length}`:`Showing ${matches.length} servers`}</p>
 <div className="directory-grid">{matches.map(({g,ready},i)=>{const body=<><div className="directory-card-top">{g.icon?<Image src={`https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=160`} alt="" width={58} height={58} unoptimized/>:<span className="directory-initials">{g.name.slice(0,2).toUpperCase()}</span>}<span className={`guild-state ${ready?'guild-ready':''}`}>{ready?(cs?'Pogxyz přidán':'Pogxyz added'):(cs?'Bez bota':'Not added')}</span></div><h2>{g.name}</h2><p>{typeof g.members==='number'?<><IconUsers width={15} height={15}/>{g.members.toLocaleString(cs?'cs-CZ':'en-GB')} {cs?'členů':'members'}</>:ready?(cs?'Vše připraveno. Nastav si server po svém.':'Ready to go. Make this server your own.'):(cs?'Pozvi Pogxyz a odemkni správu serveru.':'Invite Pogxyz to start managing this server.')}</p><span className="directory-card-action">{ready?(cs?'Spravovat server':'Manage server'):(cs?'Přidat na server':'Add to server')}{ready?<IconArrowLeft className="rotate-180" width={18} height={18}/>:<IconPlus width={18} height={18}/>}</span></>;
 return <motion.div key={g.id} initial={{opacity:0,y:reduced?0:10}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.25,delay:reduced?0:Math.min(i,6)*.035}}>{ready?<Link className="directory-card" href={`/dashboard/${g.id}`}>{body}</Link>:<a className="directory-card directory-add" href={`${botInvite}&guild_id=${g.id}`} target="_blank" rel="noopener noreferrer">{body}</a>}</motion.div>})}</div>
 {matches.length===0&&<div className="directory-empty"><IconSearch width={30} height={30}/><h2>{cs?'Tady zatím žádný server není.':'No servers here yet.'}</h2><p>{query?(cs?'Zkus kratší název nebo jiný filtr.':'Try a shorter name or a different filter.'):(cs?'Zobrazují se jen servery, které máš oprávnění spravovat.':'Only servers you have permission to manage appear here.')}</p>{(query||filter!=='all')&&<button className="btn-ghost" onClick={()=>{setQuery('');setFilter('all');}}>{cs?'Vymazat filtry':'Clear filters'}</button>}</div>}</section>;
}
