'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import { verifyStaff } from '@/lib/staff';
import { getBotGuildIds } from '@/lib/redis';
export async function inspectCommandRegistration(guildId:string){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 const staff=await verifyStaff();if(!staff.ok)return {ok:false as const,message:'Přístup zamítnut. / Access denied.'};
 if(!/^\d{17,20}$/.test(guildId))return {ok:false as const,message:'Vyber server. / Choose a server.'};
 try{
  if(!(await getBotGuildIds()).includes(guildId))return {ok:false as const,message:'Bot není na tomto serveru. / Bot is not on this server.'};
  const token=process.env.DISCORD_BOT_TOKEN,appId=process.env.DISCORD_CLIENT_ID||process.env.AUTH_DISCORD_ID;
  if(!token||!appId)return {ok:false as const,message:'Chybí nastavení Discord API. / Discord API is not configured.'};
  const headers={Authorization:`Bot ${token}`};const base=`https://discord.com/api/v10/applications/${appId}`;
  const responses=await Promise.all([fetch(`${base}/commands`,{headers,cache:'no-store',signal:AbortSignal.timeout(8000)}),fetch(`${base}/guilds/${guildId}/commands`,{headers,cache:'no-store',signal:AbortSignal.timeout(8000)})]);
  if(responses.some(r=>!r.ok))return {ok:false as const,message:'Discord kontrolu neumožnil. Zkus to později. / Discord check failed; try again later.'};
  const [global,local]:{name:string;type:number}[][]=await Promise.all(responses.map(r=>r.json()));
  const keys=new Set(global.map(c=>`${c.type}:${c.name}`));
  return {ok:true as const,globalCount:global.length,localCount:local.length,duplicates:local.filter(c=>keys.has(`${c.type}:${c.name}`)).map(c=>c.name),checkedAt:Date.now()};
 }catch{return {ok:false as const,message:'Kontrola se nezdařila. / Check failed.'};}
})()); }
