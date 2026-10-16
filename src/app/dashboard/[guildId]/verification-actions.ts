'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import {z} from 'zod';
import {verifyGuildAccess} from '@/lib/access';
import {validateGuildResources} from '@/lib/guild-resources';
import {redisClient} from '@/lib/redis';
import {safeVerificationRole} from '@/lib/verification';
import {verificationDiscord} from '@/lib/verification-server';
import {revalidatePath} from 'next/cache';
const id=z.string().regex(/^\d{17,20}$/);
const schema=z.object({enabled:z.boolean(),roleId:id.nullable(),logChannelId:id.nullable(),minAccountDays:z.number().int().min(0).max(365),title:z.string().trim().min(3).max(100),description:z.string().trim().min(10).max(1500)}).refine(c=>!c.enabled||!!c.roleId);
export async function saveVerification(guild:string,raw:unknown){ return localizeActionResult(await (async () => {
 await assertWebOperational();
 const access=await verifyGuildAccess(guild);if(!access.ok||!access.botPresent)return {ok:false,message:'Přístup zamítnut. / Access denied.'};
 const parsed=schema.safeParse(raw);if(!parsed.success)return {ok:false,message:'Zkontroluj roli, texty a stáří účtu 0–365 dní. / Check role, text and account age (0–365 days).'};
 const c=parsed.data;try{
 if(c.enabled&&(!process.env.TURNSTILE_SECRET_KEY||!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY))return {ok:false,message:'Nejdříve je nutné připojit CAPTCHA na webu. / CAPTCHA must be configured on the website first.'};
 const error=await validateGuildResources(guild,[{id:c.logChannelId,types:[0]}],[c.roleId]);if(error)return {ok:false,message:error};
 if(c.roleId){const [roles,bot]=await Promise.all([verificationDiscord('/guilds/'+guild+'/roles'),verificationDiscord('/users/@me')]);const me=await verificationDiscord('/guilds/'+guild+'/members/'+bot.id);const highest=Math.max(0,...roles.filter((r:any)=>me.roles.includes(r.id)).map((r:any)=>r.position));if(!safeVerificationRole(roles.find((r:any)=>r.id===c.roleId),guild,highest))return {ok:false,message:'Vyber běžnou roli bez správcovských oprávnění pod rolí bota. / Select a non-privileged role below the bot.'};}
 const result=await redisClient().eval<string[],number>("local c=cjson.decode(redis.call('GET',KEYS[1]) or '{}');local v=cjson.decode(ARGV[1]);if v.enabled and c.autoroleId==v.roleId then return 0 end;c.verification=v;redis.call('SET',KEYS[1],cjson.encode(c));return 1",['pogxyz:guild:'+guild],[JSON.stringify({...c,revision:crypto.randomUUID()})]);
 if(result!==1)return {ok:false,message:'Ověřovací role nesmí být současně autorole. / Verification role must not be the join autorole.'};
 revalidatePath('/dashboard/'+guild);revalidatePath('/verify/'+guild);return {ok:true,message:'Ověřování uloženo. / Verification saved.'};
 }catch{return {ok:false,message:'Nastavení se nepodařilo ověřit nebo uložit. / Could not validate or save settings.'};}
})()); }