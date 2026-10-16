import type { GuildConfig } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { IconShield, IconTicket, IconVideo, IconLock, IconBook, IconArrowLeft } from '@/components/icons';
import './community-tools.css';

export function ModuleOverview({config,lang}:{config:GuildConfig|null;lang:Locale}) {
  const cs=lang==='cs';
  const items=[
    {id:'automod',name:'Automod',icon:IconShield,on:config?.automod?.enabled,desc:cs?'Pravidla chatu a ochrana před spamem.':'Chat rules and protection from spam.'},
    {id:'overeni',name:cs?'Ověřování':'Verification',icon:IconLock,on:config?.verification?.enabled,desc:cs?'První bezpečný krok pro nové členy.':'A safer first step for new members.'},
    {id:'tickety',name:cs?'Tickety':'Tickets',icon:IconTicket,on:config?.ticketsEnabled,desc:cs?'Soukromé požadavky a tým podpory.':'Private requests and your support team.'},
    {id:'youtube',name:'YouTube',icon:IconVideo,on:config?.youtube?.enabled,desc:cs?'Nová videa rovnou v komunitě.':'New uploads delivered to your community.'},
  ];
  return <section className="module-overview">
    <div className="module-overview-heading"><div><h2>{cs?'Co chceš dnes nastavit?':'What would you like to set up?'}</h2><p>{cs?'Vyber funkci a pokračuj rovnou k jejímu nastavení.':'Choose a feature to go straight to its settings.'}</p></div><a href="#navody"><IconBook width={17} height={17}/>{cs?'Otevřít návody':'Open guides'}</a></div>
    <div className="module-overview-grid">{items.map(item=><a href={`#${item.id}`} key={item.id} className="module-overview-card"><span className="module-overview-icon"><item.icon width={21} height={21}/></span><span className="module-overview-state" data-enabled={Boolean(item.on)}>{item.on?(cs?'Zapnuto':'Enabled'):(cs?'Vypnuto':'Disabled')}</span><strong>{item.name}</strong><p>{item.desc}</p><span className="module-overview-link">{cs?'Nastavit':'Configure'}<IconArrowLeft width={15} height={15} className="rotate-180"/></span></a>)}</div>
    <small>{cs?'Stavy odpovídají uloženému nastavení. Oprávnění na Discordu ověříš příkazem /diagnose.':'States reflect saved settings. Use /diagnose to check Discord permissions.'}</small>
  </section>;
}
