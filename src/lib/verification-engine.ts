import {safeVerificationRole,discordAccountAge,type VerificationConfig} from './verification';
type Dependencies={config:()=>Promise<VerificationConfig|undefined>;challenge:(token:string,binding:string)=>Promise<boolean>;limit:()=>Promise<boolean>;discord:(path:string,method?:string,body?:unknown)=>Promise<any>;operational:()=>Promise<void>;audit:(row:Record<string,unknown>)=>Promise<void>};
export async function runVerification(guild:string,user:string,token:string,revision:string,deps:Dependencies){
 const fail=(message:string)=>({ok:false,message});
 if(!/^\d{17,20}$/.test(guild)||!/^\d{17,20}$/.test(user)||typeof token!=='string'||token.length<10||token.length>3000)return fail('Neplatný požadavek. / Invalid request.');
 if(!await deps.limit())return fail('Příliš mnoho pokusů. Počkej 10 minut. / Too many attempts. Wait 10 minutes.');
 const cfg=await deps.config();if(!cfg?.enabled||!cfg.roleId||!cfg.revision||cfg.revision!==revision||!Number.isInteger(cfg.minAccountDays)||cfg.minAccountDays<0||cfg.minAccountDays>365)return fail('Ověření je vypnuté nebo se změnilo nastavení. Obnov stránku. / Verification is disabled or settings changed. Refresh this page.');
 if(!await deps.challenge(token,guild+'_'+user))return fail('Bezpečnostní kontrola selhala nebo vypršela. Zkus ji znovu. / Security check failed or expired. Try again.');
 const [member,roles,bot]=await Promise.all([deps.discord('/guilds/'+guild+'/members/'+user),deps.discord('/guilds/'+guild+'/roles'),deps.discord('/users/@me')]);
 if(!member?.user||member.user.id!==user||member.user.bot||member.pending)return fail('Nejprve vstup na server a dokonči jeho Discord pravidla. Bot účty nelze ověřit. / Join the server and complete Discord membership screening first. Bot accounts cannot verify.');
 if(discordAccountAge(user)<cfg.minAccountDays)return fail('Účet musí být starý alespoň '+cfg.minAccountDays+' dní. / Account must be at least '+cfg.minAccountDays+' days old.');
 const me=await deps.discord('/guilds/'+guild+'/members/'+bot.id);
 const highest=Math.max(0,...roles.filter((r:any)=>me.roles.includes(r.id)).map((r:any)=>r.position));
 const role=roles.find((r:any)=>r.id===cfg.roleId);
 if(!safeVerificationRole(role,guild,highest))return fail('Ověřovací role není bezpečná nebo je nad rolí bota. Kontaktuj správce. / Verification role is unsafe or above the bot. Contact an administrator.');
 if(member.roles.includes(cfg.roleId))return {ok:true,message:'Už jsi ověřený. / You are already verified.'};
 // Recheck configuration and lockdown immediately before granting a role.
 const latest=await deps.config();if(!latest?.enabled||latest.revision!==cfg.revision||latest.roleId!==cfg.roleId||latest.minAccountDays!==cfg.minAccountDays)return fail('Nastavení se změnilo. Obnov stránku. / Settings changed. Refresh the page.');
 await deps.operational();
 await deps.discord('/guilds/'+guild+'/members/'+user+'/roles/'+cfg.roleId,'PUT');
 let logged=true;try{await deps.audit({userId:user,at:Date.now(),roleId:cfg.roleId});if(cfg.logChannelId)await deps.discord('/channels/'+cfg.logChannelId+'/messages','POST',{content:'✅ Pogxyz verification · <@'+user+'> · CAPTCHA + Discord',allowed_mentions:{parse:[]}});}catch{logged=false;}
 return {ok:true,message:logged?'Ověření dokončeno. Vrať se na Discord. / Verified. Return to Discord.':'Role přidělena; zápis do logu selhal. / Role granted; audit log could not be written.'};
}