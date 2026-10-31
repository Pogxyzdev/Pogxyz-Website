import {resolveLocale} from './lib/locale';
import {NextRequest,NextResponse} from 'next/server';
import {readExecutiveStateCached,controlCommand} from './lib/executive';
import {upstashEnv} from './lib/upstash-env';
const html=(mode:string,lang:'cs'|'en')=>`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pogxyz — Lockdown</title><style>body{margin:0;background:#0c0a12;color:#eee9ff;font:17px system-ui;display:grid;place-items:center;min-height:100vh}main{max-width:560px;padding:40px;border-left:3px solid #a679fa}small{color:#b991ff;letter-spacing:.2em}h1{font-size:48px;margin:20px 0}p{line-height:1.8;color:#b5adca}a{color:#d4b6ff}span{font-size:64px}</style><main><span>♜</span><br><small>POGXYZ / SYSTEM PROTECTION</small><h1>${lang==='en'?(mode==='maintenance'?'Under maintenance':mode==='resuming'?'Restoring service':'Lockdown is active'):(mode==='maintenance'?'Probíhá údržba':mode==='resuming'?'Obnovujeme provoz':'Lockdown je aktivní')}</h1><p>${lang==='en'?'Website access is temporarily suspended.':'Přístup k webu je dočasně pozastaven.'}</p><a href="/">${lang==='en'?'Check again':'Zkontrolovat dostupnost'}</a></main></html>`;
// Lokální vývoj bez Upstash: web běží v normálním režimu, aby šel prohlížet design (produkce dál fail-closed).
const localDevWithoutRedis=process.env.NODE_ENV==='development'&&!upstashEnv().url;
export async function middleware(req:NextRequest){
 let mode='unavailable',revision='';if(localDevWithoutRedis)mode='normal';else try{const s=await readExecutiveStateCached();mode=s.mode;revision=s.revision;}catch{}
 if(req.nextUrl.pathname==='/api/system-state')return NextResponse.json({mode,revision,checkedAt:Date.now()},{headers:{'Cache-Control':'no-store'}});
 if(mode!=='normal')return new NextResponse(req.method==='GET'&&!req.nextUrl.pathname.startsWith('/api/')?html(mode,resolveLocale(req.cookies.get('pogxyz_lang')?.value,req.headers.get('accept-language')||'')):JSON.stringify({error:'System unavailable',mode}),{status:503,headers:{'Content-Type':req.method==='GET'&&!req.nextUrl.pathname.startsWith('/api/')?'text/html; charset=utf-8':'application/json','Cache-Control':'no-store','Retry-After':'30','X-Pogxyz-Mode':mode}});
 if(req.nextUrl.pathname==='/lockdown')return NextResponse.redirect(new URL('/',req.url));
 if(req.method==='POST'&&!localDevWithoutRedis){
  if(req.headers.get('sec-fetch-site')==='cross-site')return new NextResponse('Forbidden',{status:403});
  if(Number(req.headers.get('content-length')||0)>1048576)return new NextResponse('Too large',{status:413});
  const ip=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'local';
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip.slice(0,200))))).map(x=>x.toString(16).padStart(2,'0')).join('');
  try{const n=await controlCommand(['EVAL',"local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],60) end;return n",1,'pogxyz:security:requests:'+hash]);if(n>90)return new NextResponse('Too many requests',{status:429,headers:{'Retry-After':'60'}});}catch{return new NextResponse('Unavailable',{status:503});}
 }
 const nonce=btoa(crypto.randomUUID());
 const csp=["default-src 'self'","base-uri 'self'","object-src 'none'","frame-ancestors 'none'","form-action 'self' https://discord.com",`script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${process.env.NODE_ENV==='development'?"'unsafe-eval'":''} https://challenges.cloudflare.com https://*.trustpilot.com`,"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https:","font-src 'self'","connect-src 'self' https://challenges.cloudflare.com https://*.trustpilot.com","frame-src https://challenges.cloudflare.com https://*.trustpilot.com","worker-src 'self' blob:"].join('; ');
 const headers=new Headers(req.headers);headers.set('x-nonce',nonce);headers.set('Content-Security-Policy',csp);
 const res=NextResponse.next({request:{headers}});res.headers.set('Content-Security-Policy',csp);res.headers.set('Cache-Control','private, no-store');res.headers.set('X-Pogxyz-Mode','normal');return res;
}
export const config={runtime:'nodejs',matcher:['/((?!_next/static|_next/image|favicon.svg|pogxyz-logo.png).*)']};
