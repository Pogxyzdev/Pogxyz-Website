'use client';

import { ResourceSelect } from '@/components/ResourceSelect';
import { AutomodConfig } from '../dashboard/[guildId]/AutomodConfig';
import { useState } from 'react';
import { GuildShell } from '../dashboard/[guildId]/GuildShell';
import { IconShield, IconTicket, IconSliders, IconSparkles, IconDashboard, IconLightbulb, IconMail, IconImage } from '@/components/icons';
import { SuggestionsConfig } from '../dashboard/[guildId]/SuggestionsConfig';
import { InvitesConfig } from '../dashboard/[guildId]/InvitesConfig';
import { WelcomeCardConfig } from '../dashboard/[guildId]/WelcomeCardConfig';
import { AiShieldConfig } from '../dashboard/[guildId]/AiShieldConfig';

const previewChannels = [{ id: '10000000000000002', name: 'obecné' }, { id: '10000000000000003', name: 'návrhy' }, { id: '10000000000000004', name: 'tým-návrhy' }];
const previewRoles = [{ id: '10000000000000001', name: 'Moderátor' }, { id: '10000000000000005', name: 'Zvač' }, { id: '10000000000000006', name: 'Ambasador' }];
const now = Date.now();
const shieldPreview = {
  days: Array.from({ length: 14 }, (_, i) => ({ date: new Date(now - (13 - i) * 86400e3).toISOString().slice(0, 10), total: [0, 2, 1, 0, 3, 1, 0, 4, 2, 1, 0, 2, 5, 1][i] })),
  totals: { actions: 14, tp: 17, fp: 1, appeals: 2, threat: 3, harassment: 9, scam: 6, self_harm: 1, doxxing: 3 },
  usedToday: 23,
  incidents: [
    { id: 'a1b2c3d4e5f6', source: 'ai' as const, userId: '1', channelId: '2', category: 'threat' as const, severity: 3, confidence: 'high' as const, reasonCs: 'Zpráva obsahuje konkrétní výhrůžku a zmínku o bydlišti.', reasonEn: 'Concrete threat mentioning where the person lives.', action: 'timeout' as const, excerpt: 'vím kde bydlíš, počkej si na mě zítra', createdAt: now - 3600e3, feedback: 'ok' as const, appealed: false },
    { id: 'b2c3d4e5f6a1', source: 'local' as const, userId: '3', channelId: '2', category: 'scam' as const, severity: 3, confidence: 'high' as const, reasonCs: 'Podvržený odkaz napodobující discord (dlscord-gift.com).', reasonEn: 'Look-alike discord link (dlscord-gift.com).', action: 'timeout' as const, excerpt: 'Free nitro https://dlscord-gift.com/claim @everyone', createdAt: now - 7200e3, feedback: null, appealed: false },
    { id: 'c3d4e5f6a1b2', source: 'ai' as const, userId: '4', channelId: '2', category: 'self_harm' as const, severity: 3, confidence: 'medium' as const, reasonCs: 'Autor naznačuje, že je v krizi — nabídnuta pomoc.', reasonEn: 'The author signals a crisis — help offered.', action: 'care' as const, excerpt: 'už nechci nic, nemá to smysl', createdAt: now - 86400e3, feedback: null, appealed: false },
    { id: 'd4e5f6a1b2c3', source: 'ai' as const, userId: '5', channelId: '2', category: 'harassment' as const, severity: 2, confidence: 'high' as const, reasonCs: 'Opakované urážky mířené na konkrétního člena.', reasonEn: 'Repeated insults aimed at a member.', action: 'delete' as const, excerpt: 'ty jsi fakt k ničemu, nikdo tě tu nechce', createdAt: now - 2 * 86400e3, feedback: 'fp' as const, appealed: true },
  ],
};

const communityPanels = [
  { id: 'ai-shield', label: 'Pogxyz Shield', icon: <IconShield width={18} height={18} />, node: <AiShieldConfig guildId="preview" lang="cs" textChannels={previewChannels} roles={previewRoles} overview={shieldPreview} initial={undefined} /> },
  { id: 'navrhy', label: 'Návrhy', icon: <IconLightbulb width={18} height={18} />, node: <SuggestionsConfig guildId="preview" lang="cs" botName="Pogxyz" botAvatar="/pogxyz-logo.png" textChannels={previewChannels} roles={previewRoles} initial={{ enabled: true, channelId: '10000000000000003', reviewChannelId: '10000000000000004', archiveChannelId: null, managerRoleIds: ['10000000000000001'], blockedRoleIds: [], allowAnonymous: false, allowSelfVote: true, createThreads: true, convertMessages: false, dmAuthor: true, lockVotesOnDecision: true, requireReason: true, cooldownMinutes: 10, minLength: 10, maxLength: 1000 }}
    overview={{ total: 47, byStatus: { review: 2, open: 9, considering: 3, approved: 14, denied: 11, implemented: 8 }, items: [
      { n: 47, authorId: '1', authorTag: 'pogfan', anonymous: false, content: 'Přidejte kanál s memy a týdenní soutěž o nejlepší meme.', status: 'open', createdAt: now - 3600e3, reason: null, channelId: null, messageId: null, up: 14, down: 6 },
      { n: 46, authorId: '2', authorTag: 'kocka', anonymous: true, content: 'Hudební večer každý pátek ve voice kanálu.', status: 'approved', createdAt: now - 86400e3, reason: 'Skvělý nápad!', channelId: null, messageId: null, up: 31, down: 2 },
      { n: 45, authorId: '3', authorTag: 'raider', anonymous: false, content: 'Zrušit všechna pravidla.', status: 'denied', createdAt: now - 2 * 86400e3, reason: 'Pravidla zůstávají.', channelId: null, messageId: null, up: 1, down: 22 },
    ] }} /> },
  { id: 'pozvanky', label: 'Pozvánky', icon: <IconMail width={18} height={18} />, node: <InvitesConfig guildId="preview" lang="cs" textChannels={previewChannels} roles={previewRoles} initial={{ enabled: true, logChannelId: '10000000000000002', fakeAccountDays: 7, countLeaves: true, rewards: [{ invites: 5, roleId: '10000000000000005' }, { invites: 25, roleId: '10000000000000006' }] }}
    leaderboard={[
      { id: '1', name: 'Dragbloxon', avatar: 'https://cdn.discordapp.com/embed/avatars/1.png', total: 42, joins: 50, left: 6, fake: 2, bonus: 0 },
      { id: '2', name: 'pogfan', avatar: 'https://cdn.discordapp.com/embed/avatars/2.png', total: 18, joins: 20, left: 3, fake: 1, bonus: 2 },
      { id: '3', name: 'kocka', avatar: 'https://cdn.discordapp.com/embed/avatars/3.png', total: 7, joins: 8, left: 1, fake: 0, bonus: 0 },
    ]} /> },
  { id: 'uvitani', label: 'Uvítací obrázek', icon: <IconImage width={18} height={18} />, node: <WelcomeCardConfig guildId="preview" lang="cs" guildName="Pogxyz Community" initial={{ enabled: true, theme: 'halloween', backgroundUrl: null, accentColor: null, overline: 'NOVÝ ČLEN', title: 'Vítej, {username}!', subtitle: 'Jsi náš {count}. člen na serveru {server}' }} /> },
];

function PreviewSettings({ title, description, options }: { title: string; description: string; options: string[] }) {
  const [enabled, setEnabled] = useState<string[]>(options.slice(0, 2));
  const [saved, setSaved] = useState(false);
  return <section className="card mt-8"><div className="border-b border-white/10 pb-6"><span className="text-xs text-brand-300">NASTAVENÍ MODULU</span><h2 className="mt-2 text-2xl font-bold text-white">{title}</h2><p className="mt-2 text-sm text-slate-400">{description}</p></div>
    <div className="divide-y divide-white/5">{options.map(option => <label key={option} className="flex cursor-pointer items-center justify-between gap-6 py-6"><span className="text-sm text-slate-200">{option}</span><input type="checkbox" className="h-5 w-5 accent-violet-500" checked={enabled.includes(option)} onChange={() => { setEnabled(old => old.includes(option) ? old.filter(x => x !== option) : [...old, option]); setSaved(false); }} /></label>)}</div>
    <div className="mt-4 border-t border-white/10 pt-6"><label className="block text-sm text-slate-300">Kanál pro oznámení<ResourceSelect name="previewChannel" label="Kanál pro oznámení" options={Array.from({length:35},(_,i)=>({id:String(10000000000000000n+BigInt(i)),name:i===0?'obecné':i===1?'moderace':`kanál-${i}`,group:i<10?'Komunita':'Podpora'}))} onChange={()=>setSaved(false)} prefix="#"/></label></div>
    <div className="mt-8 flex flex-wrap items-center gap-4"><button className="btn-primary" onClick={() => setSaved(true)}>Vyzkoušet uložení</button><p role="status" className="text-xs text-slate-400">{saved ? 'Ukázka uložena v tomto náhledu. Discord nebyl změněn.' : 'Ukázková nastavení platí do obnovení stránky.'}</p></div>
  </section>;
}

export function DashboardPreview() {
  const modules = [
    { id: 'moderation', icon: <IconShield width={18} height={18} />, label: 'Moderace', description: 'Nastav pravidla a nech Pogxyz hlídat pořádek.', options: ['Ochrana proti spamu', 'Blokování nevyžádaných pozvánek', 'Záznam moderátorských akcí'] },
    { id: 'tickets', icon: <IconTicket width={18} height={18} />, label: 'Tickety', description: 'Dej každému dotazu vlastní prostor.', options: ['Soukromé tickety', 'Upozornění týmu podpory', 'Archivace uzavřených ticketů'] },
    { id: 'community', icon: <IconSparkles width={18} height={18} />, label: 'Komunita', description: 'Přivítej nové členy a podpoř aktivitu.', options: ['Uvítací zprávy', 'Automatické přidělení role', 'Oznámení nových úrovní'] },
    { id: 'settings', icon: <IconSliders width={18} height={18} />, label: 'Nastavení', description: 'Přizpůsob chování bota svému serveru.', options: ['Odpovědi pouze pro uživatele', 'Protokol změn nastavení', 'Oznámení aktualizací'] },
  ];
  const overview = <div className="mt-8"><div className="grid gap-4 sm:grid-cols-3">{[['Členové komunity', '1 284', 'Ukázkový server'], ['Aktivní moduly', '4', 'Připravené pro komunitu'], ['Otevřené tickety', '3', 'Ukázková data']].map(([label, value, sub]) => <div className="card" key={label}><p className="text-xs text-slate-400">{label}</p><p className="my-4 text-4xl font-semibold text-white">{value}</p><p className="text-xs text-slate-500">{sub}</p></div>)}</div><div className="card mt-6"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-white">Všechno důležité na jednom místě</h2><IconShield width={22} height={22} className="text-brand-300" /></div><p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">Vyber modul v levém menu. Vyzkoušej přepínače, výběr kanálu a uložení. Rychlé hledání otevřeš pomocí Ctrl K.</p><div className="mt-8 divide-y divide-white/5">{modules.map(m => <div className="flex items-center gap-4 py-4" key={m.id}><span className="rounded-lg bg-brand-500/10 p-3 text-brand-300">{m.icon}</span><div><p className="text-sm text-white">{m.label}</p><p className="mt-1 text-xs text-slate-500">{m.description}</p></div><span className="ml-auto text-xs text-brand-300">Připraveno</span></div>)}</div></div></div>;
  return <GuildShell user={{name:"Pogxyz Designer",image:"/pogxyz-logo.png"}} lang="cs" current={{ id: 'preview', name: 'Pogxyz Community', icon: null }} guilds={[]} botAvatar="/pogxyz-logo.png" header={<><div className="mb-7 rounded-lg border border-brand-400/20 bg-brand-500/10 px-4 py-3 text-xs text-brand-200">Lokální designový náhled · ukázková data · změny se neposílají na Discord</div><p className="mb-2 text-xs text-slate-500">TVŮJ SERVER, POD KONTROLOU</p><h1 className="text-4xl font-bold text-white">Vítej zpátky.</h1><p className="mt-3 text-sm text-slate-400">Dobré komunity začínají přehlednou správou.</p></>} panels={[{ id: 'overview', label: 'Přehled', icon: <IconDashboard width={18} height={18} />, node: overview }, ...communityPanels, {id:'automod',label:'Automod',icon:<IconShield width={18} height={18}/>,node:<AutomodConfig guildId="preview" initial={{enabled:true,action:'delete',muteMinutes:10,ignoredRoles:[],ignoredChannels:[],rules:{invites:true,links:false,everyone:true,duplicate:true,zalgo:false,massMention:5,emoji:0,newlines:0,spam:{messages:5,seconds:5},caps:0,badWords:[]}}} lang="cs" roles={[{id:'10000000000000001',name:'Moderátor',position:1,managed:false,color:0x8855cc}]} textChannels={[{id:'10000000000000002',name:'obecné',type:0,position:0,group:'Komunita'}]}/>}, ...modules.map(m => ({ ...m, node: <PreviewSettings title={m.label} description={m.description} options={m.options} /> }))]} />;
}
