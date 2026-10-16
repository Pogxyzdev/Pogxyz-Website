'use client';
import { useEffect, useState } from 'react';
import { useWebLocale } from './LocaleProvider';
import { BuilderCat } from './ConstructionCat';
import { NOTICE_COPY, parseNotice, type MaintenanceNotice } from '@/lib/maintenance-notice';

export function MaintenanceCard({ notice, preview = false }: { notice: MaintenanceNotice; preview?: boolean }) {
  const lang = useWebLocale(), cs = lang === 'cs', copy = NOTICE_COPY[lang][notice.type];
  return <section className="maintenance-card" data-kind={notice.type} aria-label={copy.title}>
    <div className="maintenance-cat" aria-hidden="true"><BuilderCat sign={cs ? ['ÚDRŽBA', 'POGXYZ'] : ['MAINTENANCE', 'POGXYZ']} /></div>
    <div className="maintenance-copy"><span className="maintenance-kicker"><span />{preview ? (cs ? 'NÁHLED OZNÁMENÍ' : 'ANNOUNCEMENT PREVIEW') : (cs ? 'PROVOZNÍ OZNÁMENÍ' : 'SERVICE ANNOUNCEMENT')}</span>
      <h2>{copy.title}</h2><p>{copy.text}</p>
      {(cs ? notice.detailCs : notice.detailEn) && <p className="maintenance-detail">{cs ? notice.detailCs : notice.detailEn}</p>}
      <span className="maintenance-footer">{cs ? 'Děkujeme za trpělivost. Tým Pogxyz' : 'Thank you for your patience. The Pogxyz team'}</span>
    </div>
  </section>;
}

export function MaintenanceBanner() {
  const [notice, setNotice] = useState<MaintenanceNotice | null>(null);
  useEffect(() => {
    const controller = new AbortController(); let busy = false;
    const refresh = async () => {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const response = await fetch('/api/maintenance-notice', { cache: 'no-store', signal: controller.signal });
        if (response.ok) { const next = parseNotice(await response.json()); if (!controller.signal.aborted) setNotice(next); }
      } catch { /* Retain the last confirmed announcement on a transient failure. */ }
      finally { busy = false; }
    };
    void refresh(); const timer = setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => { controller.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  return <div aria-live="polite" aria-atomic="true">{notice?.active && <div className="maintenance-placement"><MaintenanceCard notice={notice} /></div>}</div>;
}
