'use client';
import {useRef,useState} from 'react';
import {uploadApplicationImage} from './media-actions';
import {ApplicationCover} from '@/components/ApplicationCover';
export function ApplicationImageUpload({value,onChange,title,lang,onBusy}:{value?:string;onChange:(url:string)=>void;title:string;lang:'cs'|'en';onBusy:(busy:boolean)=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const input=useRef<HTMLInputElement>(null);const cs=lang==='cs';
 async function choose(file?:File){
 if(!file)return;setError('');
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){setError(cs?'Použij PNG, JPEG nebo WebP do 8 MB.':'Use PNG, JPEG or WebP up to 8 MB.');return;}
 setBusy(true);onBusy(true);
 try{
 const bitmap=await createImageBitmap(file);const scale=Math.min(1,1400/bitmap.width,700/bitmap.height);
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 let data='';for(const quality of [.86,.72,.56,.4]){data=canvas.toDataURL('image/webp',quality);if(data.length<170000)break;}
 const result=await uploadApplicationImage(data);
 if(result.ok)onChange(result.url);else setError(result.message);
 }catch{setError(cs?'Obrázek se nepodařilo načíst.':'Could not load the image.');}
 finally{setBusy(false);onBusy(false);if(input.current)input.current.value='';}
 }
 return <section className="space-y-3"><h3 className="font-semibold">{cs?'Úvodní obrázek náboru':'Opening cover image'}</h3><ApplicationCover src={value} title={title||'Join the team'}/><p className="text-sm text-slate-400">{cs?'Banner se zobrazí v nabídce i nad formulářem. Doporučený poměr 5 : 2. Po nahrání ulož nábor.':'Shown on the opening card and above the form. Recommended ratio 5:2. Save the opening after uploading.'}</p><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>choose(e.target.files?.[0])} className="block w-full text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-violet-500/20 file:px-4 file:py-2 file:text-violet-200"/>{value&&<button type="button" className="btn-ghost" disabled={busy} onClick={()=>onChange('')}>{cs?'Odebrat obrázek':'Remove image'}</button>}{busy&&<p role="status">{cs?'Připravuji obrázek…':'Preparing image…'}</p>}{error&&<p role="alert" className="text-sm text-red-300">{error}</p>}</section>;
}
