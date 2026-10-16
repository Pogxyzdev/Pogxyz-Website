'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { Locale } from '@/lib/i18n';

// Chill playlist — volně dostupné instrumentální skladby (SoundHelix, royalty-free).
// Klidně vyměň `src` za vlastní lo-fi MP3 odkazy.
const TRACKS = [
  { title: 'Good Mood', artist: 'Pog Radio', src: 'https://pixabay.com/music/electronic-no-copyright-music-491212/' },
  { title: 'Electronic Warmup', artist: 'Pog Radio', src: 'https://pixabay.com/music/future-bass-no-copyright-music-537751/' },
  { title: 'Waiting Room', artist: 'Pog Radio', src: 'https://pixabay.com/music/beats-no-copyright-music-211881/' },
  { title: 'Organic Flow', artist: 'Pog Radio', src: 'https://pixabay.com/music/beats-organic-flow-1015-remastered-485950/' },
  { title: 'Lo-fi chill', artist: 'Pog Radio', src: 'https://pixabay.com/music/beats-lo-fi-chill-295904/' },
  { title: 'Rainy Night', artist: 'Pog Radio', src: 'https://pixabay.com/music/modern-jazz-chillhop-jazz-rainy-night-552793/' },
];

const T = {
  cs: { now: 'Právě hraje', playlist: 'Playlist', start: 'Pustit rádio', vol: 'Hlasitost', prev: 'Předchozí', next: 'Další', playpause: 'Přehrát / pauza', hint: 'Prohlížeč pustí zvuk až po kliknutí — dej Play. 🎧' },
  en: { now: 'Now playing', playlist: 'Playlist', start: 'Start the radio', vol: 'Volume', prev: 'Previous', next: 'Next', playpause: 'Play / pause', hint: 'Browsers only allow sound after a click — hit Play. 🎧' },
} as const;

function Equalizer({ playing }: { playing: boolean }) {
  const bars = [0.9, 0.5, 1, 0.65, 0.4];
  return (
    <div className="flex h-6 items-end gap-1" aria-hidden>
      {bars.map((b, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full bg-brand-300"
          animate={playing ? { scaleY: [0.3, b, 0.3] } : { scaleY: 0.25 }}
          transition={playing ? { duration: 0.7 + i * 0.12, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
          style={{ height: 24, transformOrigin: 'bottom' }}
        />
      ))}
    </div>
  );
}

export function LoungeRadio({ lang }: { lang: Locale }) {
  const t = T[lang];
  const audioRef = useRef<HTMLAudioElement>(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [volume, setVolume] = useState(0.6);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const playIndex = async (i: number) => {
    setIdx(i);
    setStarted(true);
    // Počkej na re-render se správným src, pak přehraj.
    requestAnimationFrame(async () => {
      const a = audioRef.current;
      if (!a) return;
      try {
        await a.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    });
  };

  const toggle = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (!started) return playIndex(idx);
    if (a.paused) {
      try { await a.play(); setPlaying(true); } catch { /* blokováno */ }
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  const next = () => playIndex((idx + 1) % TRACKS.length);
  const prev = () => playIndex((idx - 1 + TRACKS.length) % TRACKS.length);

  const track = TRACKS[idx];

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-gradient-to-b from-brand-600/15 to-white/[0.03] p-6 backdrop-blur">
      <audio ref={audioRef} src={track.src} onEnded={next} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} preload="none" />

      <div className="flex items-center gap-4">
        {/* Otáčející se „deska" */}
        <motion.div
          className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full bg-gradient-to-br from-ink-700 to-ink-900 ring-2 ring-brand-400/30"
          animate={playing ? { rotate: 360 } : {}}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        >
          <div className="absolute inset-3 rounded-full border border-white/5" />
          <div className="grid h-7 w-7 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white">♪</div>
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="text-xs uppercase tracking-wider text-brand-300">{t.now}</div>
          <AnimatePresence mode="wait">
            <motion.div key={track.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="truncate text-lg font-bold text-white">
              {track.title}
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">{track.artist}</span>
            <Equalizer playing={playing} />
          </div>
        </div>
      </div>

      {/* Ovládání */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <button onClick={prev} aria-label={t.prev} className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/5 text-white transition-colors hover:bg-white/10">⏮</button>
        <button onClick={toggle} aria-label={t.playpause} className="grid h-14 w-14 place-items-center rounded-full bg-brand-500 text-xl text-white shadow-glow-sm transition-transform hover:bg-brand-400 active:scale-95">
          {playing ? '❚❚' : '►'}
        </button>
        <button onClick={next} aria-label={t.next} className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/5 text-white transition-colors hover:bg-white/10">⏭</button>
      </div>

      {/* Hlasitost */}
      <div className="mt-4 flex items-center gap-3">
        <span className="text-slate-400" aria-hidden>🔈</span>
        <input type="range" min={0} max={1} step={0.02} value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label={t.vol} className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 accent-brand-500" />
      </div>

      {!started && <p className="mt-3 text-center text-xs text-slate-500">{t.hint}</p>}

      {/* Playlist */}
      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{t.playlist}</div>
        <ul className="space-y-1">
          {TRACKS.map((tr, i) => (
            <li key={tr.title}>
              <button
                onClick={() => playIndex(i)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${i === idx ? 'bg-brand-500/15 text-white ring-1 ring-brand-400/25' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <span className="w-4 text-center text-xs">{i === idx && playing ? '♫' : i + 1}</span>
                <span className="truncate">{tr.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
