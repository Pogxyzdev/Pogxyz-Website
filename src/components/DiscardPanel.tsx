'use client';
import {createContext,useContext,useState,type ReactNode} from 'react';
const DiscardContext=createContext<(()=>void)|null>(null);
export const useDiscardPanel=()=>useContext(DiscardContext);
/** Remount just this module from its latest server props, preserving other open modules. */
export function DiscardPanel({children}:{children:ReactNode}){
 const [revision,setRevision]=useState(0);
 return <DiscardContext.Provider value={()=>setRevision(n=>n+1)}><div key={revision}>{children}</div></DiscardContext.Provider>;
}
