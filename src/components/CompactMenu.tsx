'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
export function CompactMenu({label,children,className=''}:{label:ReactNode;children:(close:()=>void)=>ReactNode;className?:string}){
 const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId(),reduce=useReducedMotion();
 const close=()=>{setOpen(false);trigger.current?.focus();};
 useEffect(()=>{if(!open)return;root.current?.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')?.focus();const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
 return <div ref={root} className={'compact-menu '+className} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}if(open&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')??[]);let index=items.indexOf(document.activeElement as HTMLElement);index=e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[index]?.focus();}}}>
 <button ref={trigger} type="button" className="compact-trigger" aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)} onKeyDown={e=>{if(!open&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();setOpen(true);}}}>{label}<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5"/></svg></button>
 <AnimatePresence>{open&&<motion.div id={id} role="menu" className="compact-popup" initial={{opacity:0,y:reduce?0:-7,scale:reduce?1:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:reduce?0:-4}} transition={{duration:reduce?0:.16}}>{children(close)}</motion.div>}</AnimatePresence>
 </div>;
}