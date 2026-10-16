'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import {verifySeniorStaff} from '@/lib/staff';
import {redisClient} from '@/lib/redis';
import {decodeApplicationImage,MEDIA_PREFIX} from '@/lib/application-media';
export async function uploadApplicationImage(input:string){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 const actor=await verifySeniorStaff();
 if(!actor.ok)return {ok:false as const,message:'Přístup zamítnut. / Access denied.'};
 try{
  const asset=decodeApplicationImage(input),redis=redisClient();
  const allowed=await redis.eval<string[],number>("local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],3600) end;return n",['pogxyz:apps:uploads:'+actor.discordId],[]);
  if(allowed>30)return {ok:false as const,message:'Limit 30 obrázků za hodinu. / Limit: 30 images per hour.'};
  await redis.set('pogxyz:apps:media:'+asset.id,{mime:asset.mime,data:asset.data},{nx:true,ex:86400});
  return {ok:true as const,url:MEDIA_PREFIX+asset.id,message:'Obrázek připraven. Ulož nábor. / Image ready. Save the opening.'};
 }catch{return {ok:false as const,message:'Nahrání selhalo. Použij PNG, JPEG nebo WebP do 128 kB po zmenšení. / Upload failed. Use PNG, JPEG or WebP under 128 kB after resizing.'};}
})()); }
