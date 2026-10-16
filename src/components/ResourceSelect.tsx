'use client';
import { createContext, useContext, useId, useState } from 'react';
import {useWebLocale} from './LocaleProvider';
import { Command } from 'cmdk';
import { IconSearch, IconCheck, IconChevronDown, IconX, IconHash, IconUsers } from './icons';
export const SelectionLocale = createContext<'cs'|'en'|undefined>(undefined);
export type ResourceOption = {id:string;name:string;group?:string;color?:number};
type Props = { options:ResourceOption[]; value?:string; defaultValue?:string; selected?:string[]; onChange?:(value:string)=>void; onMultiChange?:(values:string[])=>void; name?:string; id?:string; label:string; placeholder?:string; prefix?:string; disabled?:boolean };
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function ResourceSelect({options,value,defaultValue='',selected,onChange,onMultiChange,name,id,label,placeholder,prefix='',disabled}:Props){
 const webLocale=useWebLocale();const cs=(useContext(SelectionLocale)??webLocale)==='cs';const dialogId=useId();const [open,setOpen]=useState(false);const [local,setLocal]=useState(defaultValue);
 const multi=selected!==undefined;const values=multi?selected:[value??local].filter(Boolean);
 const choose=(item:string)=>{if(multi){onMultiChange?.(values.includes(item)?values.filter(v=>v!==item):[...values,item]);}else{setLocal(item);onChange?.(item);setOpen(false);}};
 const groups=Array.from(new Set(options.map(o=>o.group||'')));
 const title=(key:string)=>options.find(o=>o.id===key)?.name??`${cs?'Nedostupná položka':'Unavailable item'} · ${key}`;
 return <div className="resource-select">{name&&<input type="hidden" name={name} value={value??local}/>}
 <button id={id} type="button" className="resource-trigger" disabled={disabled} onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId} aria-label={`${label}: ${values.length?(multi?values.length:title(values[0])):(placeholder??(cs?'Nevybráno':'Not selected'))}`}><span className="resource-symbol">{prefix==='@'?<IconUsers width={17} height={17}/>:<IconHash width={17} height={17}/>}</span><span>{values.length?(multi?`${cs?'Vybráno':'Selected'}: ${values.length}`:`${prefix}${title(values[0])}`):placeholder??(cs?'Vybrat kanál nebo roli':'Choose a channel or role')}</span><IconChevronDown width={16} height={16}/></button>
 {multi&&values.length>0&&<div className="resource-chips">{values.map(key=><button type="button" key={key} onClick={()=>choose(key)} aria-label={`${cs?'Odebrat':'Remove'} ${title(key)}`}>{prefix}{title(key)}<IconX width={12} height={12}/></button>)}</div>}
 <Command.Dialog open={open} onOpenChange={setOpen} label={label} overlayClassName="command-overlay" contentClassName="command-dialog resource-dialog" filter={(v,search)=>norm(v).includes(norm(search))?1:0}>
 <div className="resource-dialog-heading"><strong>{label}</strong><button type="button" onClick={()=>setOpen(false)} aria-label={cs?'Zavřít výběr':'Close selection'}><IconX width={19} height={19}/></button></div>
 <div className="resource-search"><IconSearch width={18} height={18}/><Command.Input autoFocus placeholder={cs?'Hledat název, kategorii nebo ID…':'Search name, category or ID…'} aria-label={cs?'Hledat kanál nebo roli':'Search channels or roles'}/></div>
 <Command.List id={dialogId}><Command.Empty>{cs?'Žádná shoda. Zkus jiný název nebo ID.':'No matches. Try a different name or ID.'}</Command.Empty>
 {!multi&&<Command.Item value={cs?'Nevybráno vymazat':'Not selected clear'} onSelect={()=>choose('')}>{cs?'Bez výběru':'No selection'}{!values.length&&<IconCheck width={16} height={16}/>}</Command.Item>}
 {groups.map(group=><Command.Group key={group} heading={group||undefined}>{options.filter(o=>(o.group||'')===group).map(o=><Command.Item key={o.id} value={`${o.name} ${o.group??''} ${o.id}`} onSelect={()=>choose(o.id)}><span className="resource-option-icon" style={o.color?{color:'#'+o.color.toString(16).padStart(6,'0')}:undefined}>{prefix||'#'}</span><span><strong>{o.name}</strong><small>{o.id}</small></span>{values.includes(o.id)&&<IconCheck width={17} height={17}/>}</Command.Item>)}</Command.Group>)}
 </Command.List><div className="resource-dialog-footer"><span>{cs?'↑ ↓ výběr · Enter potvrdit · Esc zavřít':'↑ ↓ navigate · Enter select · Esc close'}</span>{multi&&<button type="button" onClick={()=>setOpen(false)}>{cs?'Hotovo':'Done'} ({values.length})</button>}</div>
 </Command.Dialog></div>;
}
