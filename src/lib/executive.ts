import 'server-only';
export const CONTROL_KEY='pogxyz:executive:control';
export type ExecutiveState={version:1;revision:string;mode:'normal'|'maintenance'|'lockdown'|'resuming';updatedAt:number};
export async function controlCommand(command:unknown[]){
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(!url||!token)throw Error('Control database unavailable');
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store',signal:AbortSignal.timeout(3500)});
 if(!r.ok)throw Error('Control database unavailable');
 const data=await r.json();if(data.error)throw Error('Control database unavailable');return data.result;
}
export async function readExecutiveState():Promise<ExecutiveState>{
 const raw=await controlCommand(['GET',CONTROL_KEY]);
 if(raw===null)return {version:1,revision:'initial',mode:'normal',updatedAt:0};
 const v=typeof raw==='string'?JSON.parse(raw):raw;
 if(v?.version!==1||!['normal','maintenance','lockdown','resuming'].includes(v.mode)||typeof v.revision!=='string'||!Number.isFinite(v.updatedAt))throw Error('Invalid control state');
 return v.resumePending===true?{...v,mode:'resuming'}:v;
}
// Middleware čte stav při každém požadavku: krátká cache šetří Upstash a při krátkém
// výpadku Redis drží poslední známý stav, místo aby celý web spadl na 503.
const FRESH_MS=5_000,STALE_MS=120_000;let cachedState:{state:ExecutiveState;at:number}|null=null;
export async function readExecutiveStateCached():Promise<ExecutiveState>{
 const now=Date.now();if(cachedState&&now-cachedState.at<FRESH_MS)return cachedState.state;
 try{const state=await readExecutiveState();cachedState={state,at:now};return state;}
 catch(e){if(cachedState&&now-cachedState.at<STALE_MS)return cachedState.state;throw e;}
}
export async function assertWebOperational(){const s=await readExecutiveState();if(s.mode!=='normal')throw Error('Pogxyz is temporarily locked.');}
