'use client';
import { useEffect, useRef, useState } from 'react';
type Result = {ok:boolean;message:string}|null;
export function useSaveVisibility(value: unknown, pending: boolean, status: Result) {
  const current = JSON.stringify(value);
  const [baseline,setBaseline] = useState(current);
  const submitted = useRef(current);
  const [notice,setNotice] = useState(false);
  useEffect(()=>{
    if(!status)return;
    if(status.ok){setBaseline(submitted.current);setNotice(true);const timer=setTimeout(()=>setNotice(false),1800);return()=>clearTimeout(timer);}
  },[status]);
  return {dirty: current!==baseline, discard:()=>{setNotice(false);return baseline===undefined?undefined:JSON.parse(baseline);}, visible: value===undefined || current!==baseline || pending || notice, capture:()=>{submitted.current=current;}};
}
