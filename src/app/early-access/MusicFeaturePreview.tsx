'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Locale } from '@/lib/i18n';

export function MusicFeaturePreview({ lang, title, description, status, tileClass }: {
  lang: Locale;
  title: string;
  description: string;
  status: string;
  tileClass: string;
}) {
  const cs = lang === 'cs';
  const [open, setOpen] = useState(false);
  const [tiltX, setTiltX] = useState(0);
  const [tiltY, setTiltY] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  function updateTilt(x: number, y: number) {
    setTiltX(x);
    setTiltY(y);
    applyTilt(x, y);
  }

  function applyTilt(x: number, y: number) {
    deckRef.current?.style.setProperty('--music-tilt-x', `${x}deg`);
    deckRef.current?.style.setProperty('--music-tilt-y', `${y}deg`);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    applyTilt(
      Math.round(((event.clientY - bounds.top) / bounds.height - 0.5) * -12),
      Math.round(((event.clientX - bounds.left) / bounds.width - 0.5) * 18),
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="music-feature-card card card-hover h-full w-full text-left"
        aria-haspopup="dialog"
      >
        <span className="flex items-start justify-between gap-3">
          <span className={`grid h-11 w-11 place-items-center rounded-xl ring-1 ${tileClass}`} aria-hidden>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
            </svg>
          </span>
          <span className="rounded-full bg-accent-400/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent-300 ring-1 ring-accent-400/30">{status}</span>
        </span>
        <span className="mt-4 block font-semibold text-white">{title}</span>
        <span className="mt-2 block text-sm leading-relaxed text-slate-400">{description}</span>
        <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-300">
          {cs ? 'Prozkoumat přehrávač' : 'Explore the player'}
          <span aria-hidden>→</span>
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="music-preview-dialog"
        aria-labelledby="music-preview-title"
        onCancel={(event) => { event.preventDefault(); setOpen(false); }}
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div className="music-preview-panel">
          <button type="button" className="music-preview-close" onClick={() => setOpen(false)} aria-label={cs ? 'Zavřít náhled' : 'Close preview'}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="m18 6-12 12M6 6l12 12" /></svg>
          </button>
          <div className="music-preview-copy">
            <span className="music-preview-eyebrow">{cs ? 'EARLY ACCESS · NÁHLED FUNKCE' : 'EARLY ACCESS · FEATURE PREVIEW'}</span>
            <h2 id="music-preview-title">{title}</h2>
            <p>{cs ? 'Představ si hudební místnost, kde playlist a moderování přehrávání drží pohromadě.' : 'A shared listening room where queues and playback controls stay in sync.'}</p>
          </div>

          <div
            ref={deckRef}
            className="music-deck"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => updateTilt(0, 0)}
          >
            <div className="music-deck-glow" aria-hidden />
            <div className="music-deck-top">
              <div className="music-deck-brand"><span className="music-deck-indicator" /> POGXYZ <span>{cs ? 'PŘEHRÁVAČ' : 'PLAYER'}</span></div>
              <div className="music-deck-wave" aria-label={cs ? 'Hudební ukázka' : 'Music preview'}><i /><i /><i /><i /><i /><i /><i /></div>
            </div>
            <div className="music-vinyl" aria-hidden>
              <div className="music-vinyl-label"><span>POGXYZ</span><small>AFTER DARK</small></div>
            </div>
            <div className="music-deck-track">
              <span className="music-deck-cover" aria-hidden>♫</span>
              <span><strong>{cs ? 'Půlnoční mix' : 'Midnight mix'}</strong><small>{cs ? 'Fronta připravená na tvém serveru' : 'A queue made for your server'}</small></span>
              <span className="music-deck-time">03:42</span>
            </div>
            <div className="music-deck-controls" aria-hidden>
              <span>↶</span><span className="music-deck-play">Ⅱ</span><span>↷</span>
            </div>
          </div>

          <fieldset className="music-tilt-controls">
            <legend>{cs ? 'Otočení přehrávače' : 'Player angle'}</legend>
            <label>{cs ? 'Náklon' : 'Tilt'}
              <input type="range" min="-12" max="12" value={tiltX} onChange={(event) => updateTilt(Number(event.target.value), tiltY)} aria-label={cs ? 'Vertikální náklon přehrávače' : 'Vertical player tilt'} />
            </label>
            <label>{cs ? 'Otočení' : 'Rotation'}
              <input type="range" min="-18" max="18" value={tiltY} onChange={(event) => updateTilt(tiltX, Number(event.target.value))} aria-label={cs ? 'Horizontální otočení přehrávače' : 'Horizontal player rotation'} />
            </label>
            <span className="music-tilt-hint">{cs ? 'Nebo pohybuj myší nad přehrávačem.' : 'Or move your pointer over the player.'}</span>
          </fieldset>

          <div className="music-preview-footer">
            <span>{cs ? 'Ukázka rozhraní · přehrávání vyžaduje Lavalink' : 'Interface preview · playback requires Lavalink'}</span>
            <button type="button" className="btn-primary min-h-11" onClick={() => setOpen(false)}>{cs ? 'Hotovo' : 'Done'}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
