// Prague is on CEST (UTC+02:00) on 25 September 2026.
export const POGXYZ_RELEASE_AT = Date.parse('2026-09-25T18:00:00+02:00');
export function releaseCountdown(now:number){
 const remaining=Math.max(0,POGXYZ_RELEASE_AT-now);
 // Round up the partial final minute so 00:00:00 means the deadline has arrived.
 const total=Math.ceil(remaining/60000);
 return {days:Math.floor(total/1440),hours:Math.floor(total/60)%24,minutes:total%60,finished:remaining===0};
}
