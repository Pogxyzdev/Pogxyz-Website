'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import {verifyHeadAdmin} from '@/lib/staff';
import {redisClient} from '@/lib/redis';
import {ERROR_LOG_LUA} from '@/lib/error-log-protocol';
import {recordStaffEvent} from '@/lib/staff-journal';
import {revalidatePath} from 'next/cache';
export async function clearBotErrors(bot:'main'|'events'){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 const actor=await verifyHeadAdmin();if(!actor.ok)return {ok:false,message:'Pouze head admin. / Head admins only.'};
 if(bot!=='main')return {ok:false,message:'Neplatný bot. / Invalid bot.'};
 try{
 await recordStaffEvent(actor.discordId,actor.name||actor.discordId,'error-log-clear',bot);
 await redisClient().eval<string[],string>(ERROR_LOG_LUA,['pogxyz:errors'],[new Date(Date.now()+1).toISOString(),'']);
 revalidatePath('/staff');return {ok:true,message:'Log vymazán. / Log cleared.'};
 }catch{return {ok:false,message:'Mazání selhalo. / Could not clear log.'};}
})()); }
