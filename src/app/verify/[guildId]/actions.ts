'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import {auth} from '@/auth';
import {redisClient,getGuildConfig} from '@/lib/redis';
import {runVerification} from '@/lib/verification-engine';
import {verificationDiscord,verificationChallenge} from '@/lib/verification-server';
export async function verifyMember(guild:string,token:string,revision:string,accepted:boolean){ return localizeActionResult(await (async () => {
 await assertWebOperational();
 const session=await auth();if(!session?.discordId||accepted!==true||typeof revision!=='string'||revision.length>80)return {ok:false,message:'Přihlas se a potvrď ověření. / Sign in and confirm verification.'};
 try{const redis=redisClient();return await runVerification(guild,session.discordId,token,revision,{
 config:async()=>(await getGuildConfig(guild))?.verification,
 challenge:verificationChallenge,discord:verificationDiscord,operational:assertWebOperational,
 limit:async()=>{const n=await redis.eval<string[],number>("local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],600) end;return n",['pogxyz:verification:rate:'+session.discordId],[]);return n<=5;},
 audit:async row=>{await redis.multi().lpush('pogxyz:verification:log:'+guild,JSON.stringify(row)).ltrim('pogxyz:verification:log:'+guild,0,199).expire('pogxyz:verification:log:'+guild,2592000).exec();}
 });}catch{return {ok:false,message:'Ověření se nepodařilo dokončit. Zkus novou kontrolu nebo kontaktuj správce. / Could not complete verification. Retry or contact an administrator.'};}
})()); }