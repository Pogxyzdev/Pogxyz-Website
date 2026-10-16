import type { Locale } from '@/lib/i18n';
import { isRelease10Enabled } from '@/lib/release-availability';
import { ReleaseCountdown } from './ReleaseCountdown';
import { ReleaseAnnouncement } from './ReleaseAnnouncement';

/** Intentionally a server component: unpublished content is not sent to visitors. */
export function ReleaseSlot({ lang }: { lang: Locale }) {
  return isRelease10Enabled() ? <ReleaseAnnouncement lang={lang} /> : <ReleaseCountdown lang={lang} />;
}
