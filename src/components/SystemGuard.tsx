'use client';
import {useEffect} from 'react';
export function SystemGuard(){useEffect(()=>{let stopped=false;let timer:ReturnType<typeof setTimeout>;async function check(){try{const r=await fetch('/api/system-state',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error();const s=await r.json();if(s.mode!=='normal'){window.location.replace('/lockdown');return;}}catch{window.location.replace('/lockdown');return;}if(!stopped)timer=setTimeout(check,5000);}timer=setTimeout(check,5000);return()=>{stopped=true;clearTimeout(timer);};},[]);return null;}
