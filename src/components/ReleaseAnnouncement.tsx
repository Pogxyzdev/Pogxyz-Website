import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { PogCatPeek } from './PogCat';
import styles from './release.module.css';

/** Render only through the server-side ReleaseSlot publication gate. */
export function ReleaseAnnouncement({ lang }: { lang: Locale }) {
  const cs = lang === 'cs';
  return <section className={`container-page ${styles.announcementWrap}`} aria-labelledby="released-heading">
    <div className={styles.announcement}>
      <span className={styles.edition}>POGXYZ / 01</span>
      <div className={styles.announcementCopy}>
        <p className={styles.eyebrow}>{cs ? 'Nová kapitola tvého serveru' : 'A new chapter for your server'}</p>
        <h2 id="released-heading">{cs ? 'Pogxyz 1.0 je tady.' : 'Pogxyz 1.0 is here.'}</h2>
        <p>{cs ? 'Moderace, podpora i zábava mají společný domov. Podívej se, co všechno máš s Pogxyz po ruce.' : 'Moderation, support and a little fun, all in one place. Take a look at what Pogxyz brings to your community.'}</p>
        <Link className={styles.releaseLink} href="/version/1.0">{cs ? 'Prohlédnout verzi 1.0' : 'Explore version 1.0'}<span aria-hidden="true">↗</span></Link>
      </div>
      <div className={styles.announcementCat} aria-hidden="true"><span>{cs ? 'Jdeme na to?' : 'Ready when you are.'}</span><PogCatPeek /></div>
    </div>
  </section>;
}
