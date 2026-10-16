'use client';
import Link from 'next/link';
import {useState} from 'react';
import {signOut} from 'next-auth/react';
import {CompactMenu} from './CompactMenu';
import {LoadingSpinner} from './LoadingSpinner';
import type {Locale} from '@/lib/i18n';
export function AccountMenu({user,lang}:{user:{name?:string|null;image?:string|null};lang:Locale}){
 const [pending,setPending]=useState(false),[error,setError]=useState(false),cs=lang==='cs';
 return <CompactMenu className="account-menu" label={<>{user.image?<img src={user.image} alt="" width={32} height={32} className="account-avatar"/>:<span className="account-avatar fallback">{(user.name||'P').slice(0,1)}</span>}<span className="account-name">{user.name||'Discord'}</span>{pending&&<LoadingSpinner small/>}</>}>{close=><><div className="account-caption">{cs?'Přihlášen přes Discord':'Signed in with Discord'}</div><Link role="menuitem" href="/dashboard" onClick={close}>{cs?'Můj dashboard':'My dashboard'}</Link><button role="menuitem" disabled={pending} onClick={async()=>{setPending(true);setError(false);try{await signOut({callbackUrl:'/'});}catch{setPending(false);setError(true);}}}>{cs?'Odhlásit se':'Log out'}</button>{error&&<p role="alert" className="account-caption">{cs?'Odhlášení selhalo. Zkus to znovu.':'Sign out failed. Try again.'}</p>}</>}</CompactMenu>;
}