'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';
import { verifyStaff } from '@/lib/staff';
import { recordStaffEvent } from '@/lib/staff-journal';
import { revalidatePath } from 'next/cache';
export async function addStaffNote(raw:unknown){ return localizeActionResult(await (async () => {
  await assertWebOperational();
 const staff=await verifyStaff();if(!staff.ok)return {ok:false,message:'Přístup zamítnut. / Access denied.'};
 if(typeof raw!=='string'||!raw.trim()||raw.length>1000)return {ok:false,message:'Poznámka musí mít 1–1000 znaků. / Use 1–1000 characters.'};
 try{await recordStaffEvent(staff.discordId,staff.name||staff.discordId,'note',raw.trim());}catch{return {ok:false,message:'Uložení selhalo. / Save failed.'};}
 revalidatePath('/staff');return {ok:true,message:'Zapsáno do provozního deníku. / Added to operations journal.'};
})()); }
