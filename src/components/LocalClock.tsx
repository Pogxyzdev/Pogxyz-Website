'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/lib/i18n';

/** Client timezone and wall clock only; SSR renders a stable placeholder. */
export function LocalClock({ lang = 'cs' }: { lang?: Locale }) {
  const [clock, setClock] = useState({ time: '--:--:--', zone: '', iso: '' });
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      }).formatToParts(now);
      const time = ['hour', 'minute', 'second'].map(type => parts.find(p => p.type === type)?.value ?? '00').join(':');
      setClock({ time, zone, iso: now.toISOString() });
    };
    update();
    const timer = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, []);
  return <div className="local-clock" title={clock.zone || undefined}>
    <span className="clock-dot" aria-hidden />
    <div><time dateTime={clock.iso || undefined} aria-label={lang === 'cs' ? 'Tvůj místní čas' : 'Your local time'}>{clock.time}</time><span className="clock-zone">{clock.zone.replaceAll('_', ' ') || (lang === 'cs' ? 'Místní čas' : 'Local time')}</span></div>
  </div>;
}
