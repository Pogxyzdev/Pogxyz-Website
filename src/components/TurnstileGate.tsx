'use client';
import {useWebLocale} from './LocaleProvider';

import { useEffect, useRef, useState } from 'react';
import {usePathname} from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; remove?: (id:string)=>void; reset?: (id:string)=>void };
    __pgxTsReady?: () => void;
  }
}

/**
 * Neviditelná Cloudflare Turnstile verifikace při vstupu na web.
 * - Běží na pozadí; widget se zobrazí JEN když Cloudflare vyžádá interakci.
 * - Výsledek se drží v sessionStorage → refresh stránky verifikaci NEopakuje,
 *   zavření záložky a nové otevření ano (přesně požadované chování).
 * - Bez NEXT_PUBLIC_TURNSTILE_SITE_KEY se nic neděje (vypnuto).
 */
export function TurnstileGate() {
  const en=useWebLocale()==='en';
  const pathname=usePathname();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const holder = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'idle' | 'verifying' | 'challenge' | 'done'>('idle');

  useEffect(() => {
    if (!siteKey || pathname.startsWith('/verify/')) return;
    try {
      if (sessionStorage.getItem('pogxyz_ts') === '1') return;
    } catch {
      return;
    }
    setPhase('verifying');

    const finish = (ok: boolean) => {
      try {
        if (ok) sessionStorage.setItem('pogxyz_ts', '1');
      } catch {}
      setPhase('done');
    };

    window.__pgxTsReady = () => {
      if (!holder.current || !window.turnstile) return finish(true);
      window.turnstile.render(holder.current, {
        sitekey: siteKey,
        language: en?'en':'cs',
        // 'interaction-only' = widget je vidět jen, když je interakce nutná
        appearance: 'interaction-only',
        callback: async (token: string) => {
          try {
            const r = await fetch('/api/turnstile', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ token }),
            });
            finish(r.ok);
          } catch {
            finish(false);
          }
        },
        'before-interactive-callback': () => setPhase('challenge'),
        'error-callback': () => finish(false),
        'timeout-callback': () => finish(false),
      });
    };

    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__pgxTsReady';
    s.async = true;
    document.head.appendChild(s);
    return () => {
      s.remove();
    };
  }, [siteKey,pathname,en]);

  if (!siteKey) return null;

  return (
    <>
      {/* Overlay jen při nutné interakci */}
      <AnimatePresence>
        {phase === 'challenge' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] grid place-items-center bg-ink-950/80 backdrop-blur-sm"
          >
            <motion.div initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }} className="card text-center">
              <p className="mb-3 text-sm text-slate-300">{en?'🛡️ Quick security check…':'🛡️ Rychlá bezpečnostní kontrola…'}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Kontejner widgetu (neviditelný, dokud CF nechce interakci) */}
      <div ref={holder} className={phase === 'challenge' ? 'fixed left-1/2 top-1/2 z-[101] -translate-x-1/2 -translate-y-1/2' : 'fixed bottom-3 right-3 z-[90]'} />

      {/* Nenápadný indikátor na pozadí */}
      <AnimatePresence>
        {phase === 'verifying' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-4 left-4 z-[90] flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/90 px-3 py-1.5 text-xs text-slate-400 backdrop-blur"
          >
            <motion.span animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}>🛡️</motion.span>
            {en?'Verifying…':'Ověřování…'}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
