'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AccountMenu } from './AccountMenu';
import { BotAvatar } from './BotAvatar';
import { LangSwitch } from './LangSwitch';
import { ThemeToggle } from './ThemeToggle';
import { DICT, type Locale } from '@/lib/i18n';
import { IconMenu, IconX, IconChevronDown, IconSparkles, IconTerminal, IconLifeBuoy, IconExternal, IconFileText, IconCrown, IconRocket, IconUsers, IconCoffee, IconShield, IconLock } from './icons';

export function Navbar({ botAvatar, botName, lang, user }: { botAvatar?: string | null; botName?: string | null; lang: Locale; user?: { name?: string | null; image?: string | null } | null }) {
  const t = DICT[lang].nav;
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const primary = [['/#funkce', t.funkce], ['/#prikazy', t.prikazy], ['/podpora', t.podpora]];
  const extra = [['/#proc', t.proc], ['/#premium', t.premium], ['/early-access', t.early], ['/application', t.nabory], ['/lounge', t.lounge], ['/podminky', t.podminky], ['/soukromi', t.soukromi]];
  const navIcons: Record<string, typeof IconMenu> = { '/#funkce': IconSparkles, '/#prikazy': IconTerminal, '/podpora': IconLifeBuoy, '/#proc': IconShield, '/#premium': IconCrown, '/early-access': IconRocket, '/application': IconUsers, '/lounge': IconCoffee, '/podminky': IconFileText, '/soukromi': IconLock };
  const navIcon = (href: string) => { const Icon = navIcons[href] ?? IconExternal; return <Icon width={17} height={17} className="nav-link-icon" aria-hidden />; };

  useEffect(() => {
    const close = (event: PointerEvent) => { if (moreRef.current && !moreRef.current.contains(event.target as Node)) setMore(false); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); setMore(false); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', key); };
  }, []);

  return <header className="brand-nav">
    <nav className="container-page brand-nav-inner" aria-label={lang === 'cs' ? 'Hlavní navigace' : 'Main navigation'}>
      <div className="nav-brand-group">{user && <AccountMenu user={user} lang={lang} />}<Link href="/" className="brand-wordmark" aria-label={lang === 'cs' ? 'Pogxyz — úvod' : 'Pogxyz — home'}><BotAvatar src={botAvatar} size={46} alt="" className="brand-logo-image" /><span className="brand-wordmark-copy"><span>{botName ?? 'Pogxyz'}</span><small><span aria-hidden="true">✦</span>{lang === 'cs' ? 'BOT PRO DISCORD' : 'DISCORD BOT'}</small></span></Link></div>
      <div className="brand-nav-links">{primary.map(([href, label]) => <Link key={href} href={href}>{navIcon(href)}{label}</Link>)}
        <div className="brand-more" ref={moreRef}><button type="button" onClick={() => setMore(value => !value)} aria-expanded={more} aria-controls="extra-navigation">{t.vice}<IconChevronDown width={15} height={15} aria-hidden /></button>
          {more && <div id="extra-navigation" className="brand-dropdown">{extra.map(([href, label]) => <Link key={href} href={href} onClick={() => setMore(false)}>{navIcon(href)}{label}</Link>)}</div>}
        </div>
      </div>
      <div className="brand-nav-actions"><div className="brand-preferences"><ThemeToggle /><LangSwitch lang={lang} /></div><Link href="/dashboard" className="dashboard-link">{t.dashboard}<IconExternal width={16} height={16} aria-hidden /></Link><button type="button" className="brand-mobile-toggle" onClick={() => setOpen(value => !value)} aria-label={open ? (lang === 'cs' ? 'Zavřít nabídku' : 'Close menu') : (lang === 'cs' ? 'Otevřít nabídku' : 'Open menu')} aria-expanded={open} aria-controls="mobile-navigation">{open ? <IconX width={21} height={21} aria-hidden /> : <IconMenu width={21} height={21} aria-hidden />}</button></div>
    </nav>
    {open && <nav id="mobile-navigation" aria-label={lang === 'cs' ? 'Mobilní navigace' : 'Mobile navigation'} className="brand-mobile-menu"><div className="brand-mobile-preferences"><ThemeToggle /><LangSwitch lang={lang} /></div>{[...primary, ...extra].map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)}><span>{navIcon(href)}{label}</span><IconExternal width={15} height={15} aria-hidden /></Link>)}<Link href="/dashboard" className="mobile-dashboard-link" onClick={() => setOpen(false)}>{t.dashboard}<IconExternal width={15} height={15} aria-hidden /></Link></nav>}
  </header>;
}
