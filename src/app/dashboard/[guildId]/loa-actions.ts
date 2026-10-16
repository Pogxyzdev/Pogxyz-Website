'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import {z} from 'zod';
import {verifyGuildAccess} from '@/lib/access';
import {validateGuildResources} from '@/lib/guild-resources';
import {redisClient} from '@/lib/redis';
import {LOA_LUA} from '@/lib/loa-protocol';
import type {LoaRecord} from '@/lib/loa';
import {revalidatePath} from 'next/cache';
const id=z.string().regex(/^\d{17,20}$/);
const schema=z.object({enabled:z.boolean(),staffRoleIds:z.array(id).max(20),approverRoleIds:z.array(id).max(20),logChannelId:id.nullable(),maxDays:z.number().int().min(1).max(90)}).refine(c=>!c.enabled||c.staffRoleIds.length>0);
async function allowed(guildId:string){if(!id.safeParse(guildId).success)return false;const a=await verifyGuildAccess(guildId);return a.ok&&a.botPresent;}
export async function saveLoa(guildId:string,raw:unknown){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 if(!await allowed(guildId))return {ok:false,message:'Přístup zamítnut. / Access denied.'};
 const r=schema.safeParse(raw);if(!r.success)return {ok:false,message:'Vyber staff role a délku 1–90 dnů. / Choose staff roles and 1–90 days.'};
 try{
 const err=await validateGuildResources(guildId,[{id:r.data.logChannelId,types:[0]}],[...r.data.staffRoleIds,...r.data.approverRoleIds]);if(err)return {ok:false,message:err};
 await redisClient().eval<string[],number>(`local c=cjson.decode(redis.call('GET',KEYS[1]) or '{}');c.loa=cjson.decode(ARGV[1]);redis.call('SET',KEYS[1],cjson.encode(c));return 1`,['pogxyz:guild:'+guildId],[JSON.stringify(r.data)]);
 revalidatePath('/dashboard/'+guildId);return {ok:true,message:'LoA nastavení uloženo. / LoA settings saved.'};
 }catch{return {ok:false,message:'Uložení selhalo. / Save failed.'};}
})()); }
export async function listLoa(guildId:string){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 if(!await allowed(guildId))return {ok:false as const,message:'Přístup zamítnut. / Access denied.'};
 try{const rows=await redisClient().get<LoaRecord[]>('pogxyz:loa:'+guildId);return {ok:true as const,rows:(Array.isArray(rows)?rows:[]).filter(r=>r.endsAt>Date.now()-30*86400000)};}catch{return {ok:false as const,message:'Načtení selhalo. / Could not load requests.'};}
})()); }
export async function decideLoa(guildId:string,userId:string,op:'approve'|'reject'){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 if(!id.safeParse(userId).success||!['approve','reject'].includes(op))return {ok:false,message:'Neplatná akce. / Invalid action.'};
 const a=await verifyGuildAccess(guildId);if(!a.ok||!a.botPresent)return {ok:false,message:'Přístup zamítnut. / Access denied.'};
 const {auth}=await import('@/auth');const session=await auth();if(!session?.discordId)return {ok:false,message:'Přihlas se znovu. / Sign in again.'};
 try{const result=await redisClient().eval<string[],number>(LOA_LUA,['pogxyz:loa:'+guildId],[String(Date.now()),op,userId,'{}',session.discordId]);return {ok:result===1,message:result===1?'Rozhodnutí uloženo. / Decision saved.':'Žádost už nelze vyřídit nebo je tvoje vlastní. / Request is no longer pending or belongs to you.'};}catch{return {ok:false,message:'Uložení selhalo. / Save failed.'};}
})()); }
