'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { completeOnboarding, skipOnboarding } from './onboarding-actions';
import { PogCat } from '@/components/PogCat';
import { toast } from '@/components/Toaster';
import { EASE } from '@/lib/motion';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: {
    welcomeT: 'Vítej v dashboardu! 👋',
    welcomeS: 'Jsem Pogxyz — tvůj parťák, co ti pohlídá server. Za minutku spolu nastavíme úplné základy. Všechno jde kdykoli změnit v záložkách.',
    start: 'Jdeme na to 🚀', skip: 'Přeskočit průvodce',
    langT: 'Jakým jazykem mám mluvit?', langS: 'Vtipy, hlášky a odpovědi na tomhle serveru. Popisky příkazů se řídí jazykem Discord klienta každého uživatele.',
    modT: 'Základy moderace', modS: 'Kam mám zapisovat moderační akce a kdo je tvůj mod tým? Klidně přeskoč — nastavíš později.',
    modlog: 'Kanál pro moderační log', modrole: 'Moderátorská role',
    welcT: 'Vítání nováčků', welcS: 'Mám nové členy vítat? Vyber kanál — text a další detaily doladíš v záložce Uvítání.',
    welcCh: 'Uvítací kanál',
    doneT: 'A je to! 🎉', doneS: 'Základy jsou nastavené. Všechno ostatní — tickety, automod, leveling, starboard — najdeš v záložkách vlevo.',
    none: '— zatím nenastavovat —',
    back: '← Zpět', next: 'Další →', finish: 'Dokončit ✨', saving: 'Ukládám…',
    stepOf: (a: number, b: number) => `Krok ${a} z ${b}`,
  },
  en: {
    welcomeT: 'Welcome to the dashboard! 👋',
    welcomeS: "I'm Pogxyz — the cat that guards your server. Let's set up the basics in a minute. Everything can be changed later in the tabs.",
    start: "Let's go 🚀", skip: 'Skip the guide',
    langT: 'Which language should I speak?', langS: "Jokes, quips and replies on this server. Command descriptions follow each user's Discord client language.",
    modT: 'Moderation basics', modS: 'Where should I log moderation actions and who is your mod team? Feel free to skip — you can set it later.',
    modlog: 'Moderation log channel', modrole: 'Moderator role',
    welcT: 'Welcoming newcomers', welcS: 'Should I greet new members? Pick a channel — text and details can be tuned in the Welcome tab.',
    welcCh: 'Welcome channel',
    doneT: 'All done! 🎉', doneS: 'The basics are set. Everything else — tickets, automod, leveling, starboard — lives in the tabs on the left.',
    none: '— skip for now —',
    back: '← Back', next: 'Next →', finish: 'Finish ✨', saving: 'Saving…',
    stepOf: (a: number, b: number) => `Step ${a} of ${b}`,
  },
} as const;

type Opt = { id: string; name: string };
const STEPS = 5;

export function Onboarding({
  guildId, lang, guildName, textChannels, roles,
}: {
  guildId: string;
  lang: Locale;
  guildName: string;
  textChannels: Opt[];
  roles: Opt[];
}) {
  const t = T[lang];
  const router = useRouter();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [botLang, setBotLang] = useState<'cs' | 'en'>(lang === 'en' ? 'en' : 'cs');
  const [modLog, setModLog] = useState('');
  const [modRole, setModRole] = useState('');
  const [welcomeCh, setWelcomeCh] = useState('');
  const [pending, startTransition] = useTransition();

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.max(0, Math.min(STEPS - 1, s + d)));
  };

  const finish = () =>
    startTransition(async () => {
      const res = await completeOnboarding(guildId, { botLang, modLogChannelId: modLog, moderatorRoleId: modRole, welcomeChannelId: welcomeCh });
      if (res.ok) {
        toast.success(res.message);
        setOpen(false);
        router.refresh();
      } else toast.error(res.message);
    });

  const skip = () =>
    startTransition(async () => {
      const res = await skipOnboarding(guildId);
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else toast.error(res.message);
    });

  const slide = {
    enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 44 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * -32 }),
  };

  const selectCls = 'input-base mt-2';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-ink-950/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={t.welcomeT}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.35, ease: EASE.out }}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-ink-900/95 shadow-2xl shadow-black/60"
          >
            <div className="h-1.5 w-full bg-white/5">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-500 to-fuchsia-500"
                initial={false}
                animate={{ width: `${((step + 1) / STEPS) * 100}%` }}
                transition={{ duration: 0.4, ease: EASE.out }}
              />
            </div>

            <div className="p-7 sm:p-8">
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div
                  key={step}
                  custom={dir}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.26, ease: EASE.out }}
                >
                  {step === 0 && (
                    <div className="text-center">
                      <div className="mx-auto -mt-2 h-32 w-32 animate-float drop-shadow-[0_0_25px_rgba(139,92,246,0.45)]">
                        <PogCat className="h-full w-full" />
                      </div>
                      <h2 className="mt-3 text-2xl font-bold text-white">{t.welcomeT}</h2>
                      <p className="mt-1 text-sm font-medium text-brand-300">{guildName}</p>
                      <p className="mt-3 text-sm leading-relaxed text-slate-400">{t.welcomeS}</p>
                    </div>
                  )}

                  {step === 1 && (
                    <div>
                      <h2 className="text-xl font-bold text-white">🌍 {t.langT}</h2>
                      <p className="mt-2 text-sm text-slate-400">{t.langS}</p>
                      <div className="mt-6 grid grid-cols-2 gap-3">
                        {([['cs', '🇨🇿', 'Čeština'], ['en', '🇬🇧', 'English']] as const).map(([code, flag, label]) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setBotLang(code)}
                            aria-pressed={botLang === code}
                            className={`cursor-pointer rounded-2xl border p-5 text-center transition-[border-color,background-color,transform] duration-[180ms] [transition-timing-function:var(--ease-out)] active:scale-[0.97] ${
                              botLang === code ? 'border-brand-400/60 bg-brand-500/15 shadow-glow-sm' : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                            }`}
                          >
                            <div className="text-3xl" aria-hidden>{flag}</div>
                            <div className={`mt-2 text-sm font-semibold ${botLang === code ? 'text-white' : 'text-slate-400'}`}>{label}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div>
                      <h2 className="text-xl font-bold text-white">🛡️ {t.modT}</h2>
                      <p className="mt-2 text-sm text-slate-400">{t.modS}</p>
                      <div className="mt-5 space-y-4">
                        <label className="block text-sm font-medium text-slate-200">
                          {t.modlog}
                          <select value={modLog} onChange={(e) => setModLog(e.target.value)} className={selectCls}>
                            <option value="">{t.none}</option>
                            {textChannels.map((c) => <option key={c.id} value={c.id}># {c.name}</option>)}
                          </select>
                        </label>
                        <label className="block text-sm font-medium text-slate-200">
                          {t.modrole}
                          <select value={modRole} onChange={(e) => setModRole(e.target.value)} className={selectCls}>
                            <option value="">{t.none}</option>
                            {roles.map((r) => <option key={r.id} value={r.id}>@ {r.name}</option>)}
                          </select>
                        </label>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div>
                      <h2 className="text-xl font-bold text-white">👋 {t.welcT}</h2>
                      <p className="mt-2 text-sm text-slate-400">{t.welcS}</p>
                      <label className="mt-5 block text-sm font-medium text-slate-200">
                        {t.welcCh}
                        <select value={welcomeCh} onChange={(e) => setWelcomeCh(e.target.value)} className={selectCls}>
                          <option value="">{t.none}</option>
                          {textChannels.map((c) => <option key={c.id} value={c.id}># {c.name}</option>)}
                        </select>
                      </label>
                    </div>
                  )}

                  {step === 4 && (
                    <div className="text-center">
                      <motion.div
                        initial={reduce ? undefined : { scale: 0.9 }}
                        animate={reduce ? undefined : { scale: 1 }}
                        transition={{ type: 'spring', duration: 0.6, bounce: 0.4 }}
                        className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-500/15 text-4xl ring-1 ring-emerald-400/30"
                      >
                        ✅
                      </motion.div>
                      <h2 className="mt-5 text-2xl font-bold text-white">{t.doneT}</h2>
                      <p className="mt-3 text-sm leading-relaxed text-slate-400">{t.doneS}</p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Ovládání */}
              <div className="mt-8 flex items-center justify-between gap-3">
                {step === 0 ? (
                  <button onClick={skip} disabled={pending} className="cursor-pointer text-sm text-slate-500 transition-colors hover:text-white disabled:opacity-50">
                    {t.skip}
                  </button>
                ) : (
                  <button onClick={() => go(-1)} disabled={pending} className="btn-ghost !px-4 !py-2 text-sm disabled:opacity-50">
                    {t.back}
                  </button>
                )}
                <span className="text-xs tabular-nums text-slate-600">{t.stepOf(step + 1, STEPS)}</span>
                {step < STEPS - 1 ? (
                  <button onClick={() => go(1)} className="btn-primary !px-5 !py-2.5 text-sm">
                    {step === 0 ? t.start : t.next}
                  </button>
                ) : (
                  <button onClick={finish} disabled={pending} className="btn-primary !px-5 !py-2.5 text-sm disabled:opacity-60">
                    {pending ? t.saving : t.finish}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
