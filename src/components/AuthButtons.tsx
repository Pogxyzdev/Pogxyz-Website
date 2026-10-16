'use client';
import {useWebLocale} from './LocaleProvider';

import { signIn, signOut } from 'next-auth/react';

function DiscordIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.317 4.369A19.79 19.79 0 0 0 16.558 3a.074.074 0 0 0-.079.037c-.34.607-.719 1.4-.984 2.022a18.27 18.27 0 0 0-5.486 0 12.6 12.6 0 0 0-1-2.022.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C1.533 7.78.792 11.144 1.155 14.463a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.04.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.105 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.371-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.009c.12.099.245.198.372.292a.077.077 0 0 1-.006.127c-.598.35-1.22.645-1.873.892a.076.076 0 0 0-.04.106c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.04.077.077 0 0 0 .032-.056c.5-3.838-.838-7.18-2.493-10.067a.061.061 0 0 0-.031-.028ZM8.02 12.443c-1.182 0-2.157-1.085-2.157-2.419 0-1.333.956-2.418 2.157-2.418 1.21 0 2.176 1.094 2.157 2.418 0 1.334-.956 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.176 1.094 2.157 2.418 0 1.334-.946 2.419-2.157 2.419Z" />
    </svg>
  );
}

export function SignInButton({ className, label, callbackUrl }: { className?: string; label?: string; callbackUrl?: string }) {
  const en=useWebLocale()==='en';
  return (
    <button onClick={() => signIn('discord', { callbackUrl: callbackUrl ?? '/dashboard' })} className={className ?? 'btn gap-2.5 bg-[#5865F2] text-white hover:bg-[#4752c4]'}>
      <DiscordIcon />
      {label ?? (en?'Sign in with Discord':'Přihlásit se přes Discord')}
    </button>
  );
}

export function SignOutButton({ label }: { label?: string }) {
  const en=useWebLocale()==='en';
  return (
    <button onClick={() => signOut({ callbackUrl: '/' })} className="text-sm text-slate-400 transition-colors hover:text-white">
      {label ?? (en?'Log out':'Odhlásit se')}
    </button>
  );
}
