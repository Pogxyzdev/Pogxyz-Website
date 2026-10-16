'use client';

// Early Access Hub — feed oznámení (zrcadlených botem z Discord kanálu) a
// příspěvků senior staffu. Design dle Emil Kowalski zásad: vstupy fadeUp bez
// scale(0), stagger 50 ms, silný ease-out, hover jen na hover zařízeních,
// exit rychlejší než enter.

import { useEffect, useMemo, useState, useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { createEaPostAction, deleteEaPostAction } from './ea-actions';
import { toast } from '@/components/Toaster';
import { EASE } from '@/lib/motion';
import type { EaFeedItem } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: {
    title: 'Early Access Hub',
    kicker: '📣 Novinky z první ruky',
    sub: 'Oznámení a zákulisí vývoje jen pro členy Early Accessu. Novinky z Discordu se tu objeví do pár minut.',
    badgeDiscord: '📣 Oznámení',
    badgeStaff: '⭐ Staff',
    empty: 'Zatím tu nic není — první novinky na cestě! 🚀',
    composerTitle: 'Nový příspěvek',
    composerHint: 'Vidí ho jen členové Early Accessu.',
    phTitle: 'Titulek (nepovinný)',
    phText: 'Co je nového? Podpora Markdownu není — piš prostě text…',
    phImage: 'https:// odkaz na obrázek',
    addImage: '+ Obrázek',
    imgNote: 'Tip: obrázek nahraj na Discord/Imgur a vlož odkaz. Discord odkazy po čase expirují — pro trvalé obrázky použij Imgur.',
    publish: '📣 Zveřejnit',
    publishing: 'Zveřejňuji…',
    delete: 'Smazat',
    deleteConfirm: 'Opravdu smazat tento příspěvek?',
    now: 'právě teď',
    minAgo: (n: number) => `před ${n} min`,
    hAgo: (n: number) => `před ${n} h`,
    dAgo: (n: number) => `před ${n} dny`,
  },
  en: {
    title: 'Early Access Hub',
    kicker: '📣 News first-hand',
    sub: 'Announcements and dev behind-the-scenes for Early Access members only. Discord news lands here within minutes.',
    badgeDiscord: '📣 Announcement',
    badgeStaff: '⭐ Staff',
    empty: 'Nothing here yet — first news incoming! 🚀',
    composerTitle: 'New post',
    composerHint: 'Visible to Early Access members only.',
    phTitle: 'Title (optional)',
    phText: 'What’s new? No Markdown — just write…',
    phImage: 'https:// image link',
    addImage: '+ Image',
    imgNote: 'Tip: upload the image to Discord/Imgur and paste the link. Discord links expire over time — use Imgur for permanent images.',
    publish: '📣 Publish',
    publishing: 'Publishing…',
    delete: 'Delete',
    deleteConfirm: 'Really delete this post?',
    now: 'just now',
    minAgo: (n: number) => `${n} min ago`,
    hAgo: (n: number) => `${n} h ago`,
    dAgo: (n: number) => `${n} d ago`,
  },
} as const;

function relTime(ts: number, t: { now: string; minAgo: (n: number) => string; hAgo: (n: number) => string; dAgo: (n: number) => string }) {
  const diff = Date.now() - ts;
  if (diff < 90_000) return t.now;
  if (diff < 3_600_000) return t.minAgo(Math.round(diff / 60_000));
  if (diff < 86_400_000) return t.hAgo(Math.round(diff / 3_600_000));
  return t.dAgo(Math.round(diff / 86_400_000));
}

function Composer({ lang }: { lang: Locale }) {
  const t = T[lang];
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const publish = () =>
    startTransition(async () => {
      const r = await createEaPostAction({ title, content, images: images.filter(Boolean) });
      if (r.ok) {
        toast.success(r.message);
        setTitle('');
        setContent('');
        setImages([]);
        router.refresh();
      } else {
        toast.error(r.message);
      }
    });

  return (
    <div className="card-toned relative overflow-hidden rounded-2xl border border-brand-400/25 bg-brand-500/[0.05] p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-white">✍️ {t.composerTitle}</div>
        <span className="text-xs text-slate-500">{t.composerHint}</span>
      </div>
      <input className="input-base mt-3" value={title} maxLength={120} placeholder={t.phTitle} onChange={(e) => setTitle(e.target.value)} />
      <textarea
        className="input-base mt-2 min-h-[96px] resize-y"
        value={content}
        maxLength={2000}
        placeholder={t.phText}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="mt-2 space-y-2">
        {images.map((url, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className="input-base flex-1 !py-2 font-mono text-xs"
              value={url}
              maxLength={600}
              placeholder={t.phImage}
              onChange={(e) => setImages((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {/^https:\/\/\S+/.test(url) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="" className="h-9 w-9 rounded-lg object-cover ring-1 ring-white/10" />
            )}
            <button
              type="button"
              onClick={() => setImages((list) => list.filter((_, j) => j !== i))}
              className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300"
              aria-label="×"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button onClick={publish} disabled={pending || !content.trim()} className="btn-primary !px-4 !py-2 text-sm disabled:opacity-50">
          {pending ? t.publishing : t.publish}
        </button>
        {images.length < 4 && (
          <button type="button" onClick={() => setImages((list) => [...list, ''])} className="btn-ghost !px-3 !py-2 text-xs">
            {t.addImage}
          </button>
        )}
        <span className="ml-auto text-[11px] tabular-nums text-slate-500">{content.length}/2000</span>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">{t.imgNote}</p>
    </div>
  );
}

function ImageGrid({ images, alt }: { images: string[]; alt: string }) {
  if (!images.length) return null;
  return (
    <div className={`mt-3 grid gap-2 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
      {images.slice(0, 4).map((url, i) => (
        <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="group/img block overflow-hidden rounded-xl border border-white/10">
          {/* Externí hosty (Imgur…) next/image nezná — <img> je tu správně. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={alt}
            loading="lazy"
            className={`w-full object-cover transition-transform duration-300 ${images.length === 1 ? 'max-h-96' : 'aspect-video'}`}
            style={{ transitionTimingFunction: 'var(--ease-out)' }}
          />
        </a>
      ))}
    </div>
  );
}

export function EarlyAccessHub({ feed, isSenior, lang }: { feed: EaFeedItem[]; isSenior: boolean; lang: Locale }) {
  const t = T[lang];
  const router = useRouter();
  const [, startTransition] = useTransition();
  const sorted = useMemo(() => [...feed].sort((a, b) => b.createdAt - a.createdAt), [feed]);

  // Novinky bez refreshe stránky — jemný poll (feed je force-dynamic).
  useEffect(() => {
    const i = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(i);
  }, [router]);

  const remove = (id: string) => {
    if (!confirm(t.deleteConfirm)) return;
    startTransition(async () => {
      const r = await deleteEaPostAction(id);
      r.ok ? toast.success(r.message) : toast.error(r.message);
      if (r.ok) router.refresh();
    });
  };

  return (
    <section className="mx-auto mt-12 max-w-2xl">
      <div className="text-center">
        <span className="text-xs font-semibold uppercase tracking-widest text-accent-300">{t.kicker}</span>
        <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{t.title}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{t.sub}</p>
      </div>

      {isSenior && (
        <div className="mt-7">
          <Composer lang={lang} />
        </div>
      )}

      <div className="mt-7 space-y-4">
        <AnimatePresence initial={false}>
          {sorted.length === 0 && (
            <p className="rounded-2xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-slate-500">{t.empty}</p>
          )}
          {sorted.map((item, i) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ delay: Math.min(i * 0.05, 0.35), duration: 0.3, ease: EASE.out }}
              className="card-shine relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5"
            >
              {/* Barevný proužek podle druhu příspěvku */}
              <span
                aria-hidden
                className={`absolute inset-y-0 left-0 w-1 ${item.kind === 'staff' ? 'bg-gradient-to-b from-accent-400 to-accent-500/40' : 'bg-gradient-to-b from-brand-400 to-fuchsia-500/40'}`}
              />
              <header className="flex items-center gap-3">
                {item.authorAvatar ? (
                  <Image src={item.authorAvatar} alt="" width={38} height={38} className="h-[38px] w-[38px] rounded-full ring-1 ring-white/15" unoptimized />
                ) : (
                  <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-600 text-sm font-bold text-white" aria-hidden>
                    {item.authorName.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-white">{item.authorName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${
                        item.kind === 'staff' ? 'bg-accent-400/15 text-accent-300 ring-accent-400/25' : 'bg-brand-500/15 text-brand-300 ring-brand-400/25'
                      }`}
                    >
                      {item.kind === 'staff' ? t.badgeStaff : t.badgeDiscord}
                    </span>
                  </div>
                  <time className="text-[11px] text-slate-500" title={new Date(item.createdAt).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}>
                    {relTime(item.createdAt, t)}
                  </time>
                </div>
                {isSenior && item.kind === 'staff' && (
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300"
                  >
                    🗑️ {t.delete}
                  </button>
                )}
              </header>
              {item.title && <h4 className="mt-3 text-base font-bold text-white">{item.title}</h4>}
              {item.content && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">{item.content}</p>}
              <ImageGrid images={item.images} alt={item.title ?? ''} />
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
