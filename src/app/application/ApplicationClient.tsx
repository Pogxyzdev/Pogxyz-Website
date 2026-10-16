'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ApplicationCover } from '@/components/ApplicationCover';
import { RecruitmentDescription } from '@/components/RecruitmentDescription';
import { submitApplication } from './actions';
import { PogCat } from '@/components/PogCat';
import { LangSwitch } from '@/components/LangSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { toast } from '@/components/Toaster';
import { IconClock, IconLifeBuoy, IconLock, IconShieldCheck, IconUsers } from '@/components/icons';
import type { AppForm, AppStatus } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const T = {
  cs: {
    heading: 'Aktuální nábory',
    sub: 'Vyplň přihlášku a řekni nám, jak bys chtěl/a týmu pomoct.',
    hello: 'Přihlášen/a jako',
    none: 'Žádné nábory právě neběží',
    noneSub: 'Momentálně nikoho nehledáme — ale sleduj náš Discord, nové nábory oznamujeme tam. 💜',
    open: 'Otevřeno',
    view: 'Zobrazit detail →',
    pages: 'stránek', questions: 'otázek',
    statusPending: '⏳ Čeká na vyhodnocení', statusApproved: '✅ Schváleno', statusRejected: '❌ Zamítnuto',
    start: '🚀 Zahájit přihlášku',
    startBlocked: 'Přihlášku už máš odeslanou — počkej na vyhodnocení.',
    backList: '← Zpět na nábory',
    pageOf: (a: number, b: number) => `Stránka ${a} z ${b}`,
    required: 'Povinná otázka',
    requiredErr: 'Vyplň prosím všechny povinné otázky (označené *).',
    prev: '← Zpět', next: 'Další →', submit: '📨 Odeslat přihlášku', submitting: 'Odesílám…',
    doneTitle: 'Přihláška odeslána! 🎉',
    doneSub: 'Tým se na ni podívá co nejdřív. Výsledek uvidíš tady na stránce u daného náboru.',
    answerPh: 'Tvoje odpověď…',
    back: '← Zpět na úvod',
    roleTitle: 'Otevřená pozice',
    roleNone: 'Žádná pozice není právě otevřená.',
    howTitle: 'Jak to probíhá',
    accountCheck: 'Tým posoudí tvoje odpovědi podle požadavků vybrané pozice.',
    reviewCheck: 'Vedení projde tvoje odpovědi a ozve se obvykle během několika dní.',
    privacyCheck: 'Přihlášku zpracovává pouze vedení týmu.',
  },
  en: {
    heading: 'Open applications',
    sub: 'Fill in the application and tell us how you would like to help the team.',
    hello: 'Signed in as',
    none: 'No openings right now',
    noneSub: 'We are not hiring at the moment — follow our Discord, new openings get announced there. 💜',
    open: 'Open',
    view: 'View details →',
    pages: 'pages', questions: 'questions',
    statusPending: '⏳ Under review', statusApproved: '✅ Approved', statusRejected: '❌ Rejected',
    start: '🚀 Start application',
    startBlocked: 'You already submitted — please wait for the review.',
    backList: '← Back to openings',
    pageOf: (a: number, b: number) => `Page ${a} of ${b}`,
    required: 'Required question',
    requiredErr: 'Please fill in all required questions (marked with *).',
    prev: '← Back', next: 'Next →', submit: '📨 Submit application', submitting: 'Submitting…',
    doneTitle: 'Application submitted! 🎉',
    doneSub: 'The team will review it as soon as possible. You will see the result here next to the opening.',
    answerPh: 'Your answer…',
    back: '← Back to home',
    roleTitle: 'Open position',
    roleNone: 'There are no open positions right now.',
    howTitle: 'How it works',
    accountCheck: 'The team reviews your answers against the role requirements.',
    reviewCheck: 'Management reviews your answers and usually gets back to you within a few days.',
    privacyCheck: 'Your application is reviewed only by team management.',
  },
} as const;

const STATUS_STYLE: Record<AppStatus, string> = {
  pending: 'bg-amber-400/15 text-amber-200 ring-amber-400/30',
  approved: 'bg-emerald-400/15 text-emerald-200 ring-emerald-400/30',
  rejected: 'bg-red-400/15 text-red-200 ring-red-400/30',
};

type View = { kind: 'list' } | { kind: 'detail'; form: AppForm } | { kind: 'fill'; form: AppForm; page: number } | {kind:'review';form:AppForm} | { kind: 'done' };

export function ApplicationClient({
  lang, forms, mySubs, userName, userAvatar,
}: {
  lang: Locale;
  forms: AppForm[];
  mySubs: Record<string, { status: AppStatus; createdAt: number }>;
  userName: string;
  userAvatar: string | null;
}) {
  const t = T[lang];
  const [view, setView] = useState<View>(() => {
    const form = forms.length === 1 ? forms[0] : null;
    return form && mySubs[form.id]?.status !== 'pending' ? { kind: 'fill', form, page: 0 } : { kind: 'list' };
  });
  const [activeFormId,setActiveFormId]=useState<string|null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(()=>{if(!['fill','review'].includes(view.kind)||!Object.values(answers).some(Boolean))return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[view.kind,answers]);
  const statusLabel = (s: AppStatus) => (s === 'pending' ? t.statusPending : s === 'approved' ? t.statusApproved : t.statusRejected);

  const countLabel=(n:number,kind:'pages'|'questions')=>lang==='cs'?(kind==='pages'?(n===1?'stránka':n<5?'stránky':'stránek'):(n===1?'otázka':n<5?'otázky':'otázek')):(n===1?(kind==='pages'?'page':'question'):t[kind]);
  const questionCount = (f: AppForm) => f.pages.reduce((n, p) => n + p.questions.length, 0);
  const openingTitle = forms.length === 1 ? forms[0].title : null;
  const heroTitle = openingTitle ? (lang === 'cs' ? `Přidej se do týmu ${openingTitle}` : `Join the ${openingTitle} team`) : t.heading;

  function validatePage(form: AppForm, pageIdx: number): boolean {
    const page = form.pages[pageIdx];
    for (const q of page.questions) {
      if (q.required && !String(answers[q.id] ?? '').trim()) {document.getElementById('answer-'+q.id)?.focus();return false;}
    }
    return true;
  }

  function submit(form: AppForm) {
    setError(null);
    startTransition(async () => {
      const res = await submitApplication(form.id, answers);
      if (res?.ok) {
        setView({ kind: 'done' });
        setAnswers({});
      } else {
        const m = res?.message ?? (lang==='en'?'Something went wrong.':'Něco se pokazilo.');
        setError(m);
        toast.error(m);
      }
    });
  }

  return (
    <div className="application-experience application-layout relative mx-auto">
      {/* Hlavička */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-white">{t.back}</Link>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 sm:inline-flex">
            {userAvatar ? (
              <Image src={userAvatar} alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-full" unoptimized />
            ) : (
              <span aria-hidden>👤</span>
            )}
            {t.hello} <span className="font-semibold text-white">{userName}</span>
          </span>
          <LangSwitch lang={lang} />
            <ThemeToggle />
        </div>
      </div>

      <header className="application-hero">
        <span className="application-eyebrow">{lang === 'cs' ? 'NÁBOR' : 'RECRUITMENT'}</span>
        <h1>{heroTitle}</h1>
        <p>{t.sub}</p>
      </header>

      <div className="application-columns">
      <section className="application-main" aria-label={lang === 'cs' ? 'Přihláška' : 'Application'}>
      <AnimatePresence mode="wait">
        {/* ===== Seznam náborů ===== */}
        {view.kind === 'list' && (
          <motion.div key="list" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
            {forms.length === 0 ? (
              <div className="card mx-auto mt-10 max-w-md text-center">
                <div className="mx-auto h-32 w-32 opacity-90"><PogCat className="h-full w-full" /></div>
                <h2 className="mt-2 text-xl font-semibold text-white">{t.none}</h2>
                <p className="mt-2 text-sm text-slate-400">{t.noneSub}</p>
              </div>
            ) : (
              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {forms.map((f, i) => {
                  const mine = mySubs[f.id];
                  return (
                    <motion.button
                      key={f.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * i }}
                      whileHover={{ y: -4 }}
                      onClick={() => setView({ kind: 'detail', form: f })}
                      className="card opening-card cursor-pointer text-left transition-colors hover:border-brand-400/40"
                    >
                      <ApplicationCover src={f.coverImage} title={f.title} emoji={f.emoji} compact/>
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-500/15 text-2xl ring-1 ring-brand-400/25" aria-hidden>{f.emoji || '📋'}</span>
                        {mine ? (
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLE[mine.status]}`}>{statusLabel(mine.status)}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                            <span className="h-1.5 w-1.5 animate-pulse-slow rounded-full bg-emerald-400" aria-hidden />
                            {t.open}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-4 text-lg font-semibold text-white">{f.title}</h2>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">{f.description.replace(/^\s*(?:## |[-*] )/gm,'').replace(/\*\*/g,'')}</p>
                      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                        <span>📄 {f.pages.length} {countLabel(f.pages.length,'pages')} · ✍️ {questionCount(f)} {countLabel(questionCount(f),'questions')}</span>
                        <span className="font-medium text-brand-300">{t.view}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ===== Detail náboru ===== */}
        {view.kind === 'detail' && (
          <motion.div key="detail" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="mx-auto mt-10 max-w-3xl">
            <button onClick={() => setView({ kind: 'list' })} className="text-sm text-slate-400 transition-colors hover:text-white">{t.backList}</button>
            <div className="card mt-4 overflow-hidden !p-0">
              <ApplicationCover src={view.form.coverImage} title={view.form.title} emoji={view.form.emoji}/>
              <div className="p-7">
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-500/15 text-3xl ring-1 ring-brand-400/25" aria-hidden>{view.form.emoji || '📋'}</span>
                  <div>
                    <h1 className="text-2xl font-bold text-white">{view.form.title}</h1>
                    <p className="mt-0.5 text-xs text-slate-500">📄 {view.form.pages.length} {t.pages} · ✍️ {questionCount(view.form)} {t.questions}</p>
                  </div>
                </div>
                <RecruitmentDescription text={view.form.description}/>
                <div className="mt-7">
                  {mySubs[view.form.id]?.status === 'pending' ? (
                    <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">⏳ {t.startBlocked}</p>
                  ) : (
                    <button
                      onClick={() => {
                        if(activeFormId!==view.form.id)setAnswers({});
                        setActiveFormId(view.form.id);
                        setError(null);
                        setView({ kind: 'fill', form: view.form, page: 0 });
                      }}
                      className="btn-primary w-full sm:w-auto"
                    >
                      {activeFormId===view.form.id&&Object.values(answers).some(Boolean)?(lang==='cs'?'Pokračovat v přihlášce':'Continue application'):t.start}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ===== Vyplňování — stránky à la Google Forms ===== */}
        {view.kind === 'fill' && (
          <motion.div key="fill" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="mx-auto mt-10 max-w-2xl">
            <div className="flex items-center justify-between">
              <button onClick={() => setView({ kind: 'detail', form: view.form })} className="text-sm text-slate-400 transition-colors hover:text-white">{t.backList}</button>
              <span className="text-sm text-slate-400">{view.form.emoji} <span className="font-medium text-white">{view.form.title}</span></span>
            </div>

            <nav className="application-steps" aria-label={lang==='cs'?'Průběh přihlášky':'Application progress'}>{view.form.pages.map((page,index)=><span key={page.id} aria-current={index===view.page?'step':undefined} data-complete={index<view.page}><b>{index<view.page?'✓':index+1}</b>{page.title}</span>)}<span><b>✓</b>{lang==='cs'?'Kontrola':'Review'}</span></nav>
            <p className="mt-4 text-sm text-slate-400">{lang==='cs'?'Můžeš se vracet mezi kroky. Odpovědi zůstanou zachované během této návštěvy.':'Move between steps freely. Your answers stay here during this visit.'}</p>
            <AnimatePresence mode="wait">
              <motion.div
                key={view.page}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="card mt-4 overflow-hidden !p-0"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-fuchsia-500 to-brand-500" aria-hidden />
                <div className="p-7">
                  <h2 className="text-xl font-bold text-white">{view.form.pages[view.page].title}</h2>
                  {view.form.pages[view.page].intro && (
                    <p className="mt-1.5 whitespace-pre-line text-sm text-slate-400">{view.form.pages[view.page].intro}</p>
                  )}
                  <div className="mt-6 space-y-6">
                    {view.form.pages[view.page].questions.map((q, qi) => {
                      const missing = error && q.required && !String(answers[q.id] ?? '').trim();
                      const val = answers[q.id] ?? '';
                      return (
                        <div key={q.id} className={`rounded-2xl border p-4 transition-colors ${missing ? 'border-red-400/50 bg-red-500/[0.04]' : 'border-white/10 bg-white/[0.02] focus-within:border-brand-400/40'}`}>
                          <label htmlFor={'answer-'+q.id} className="flex items-start gap-2.5 text-base font-semibold text-slate-200">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-[11px] font-bold text-brand-200 ring-1 ring-brand-400/25" aria-hidden>
                              {qi + 1}
                            </span>
                            <span>
                              {q.label} {q.required && <span className="text-brand-300" title={t.required}>*</span>}
                            </span>
                          </label>
                          {q.type === 'long' ? (
                            <>
                              <textarea id={'answer-'+q.id} aria-required={q.required} aria-invalid={Boolean(missing)}
                                value={val}
                                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                                rows={4}
                                maxLength={2000}
                                placeholder={q.placeholder || t.answerPh}
                                className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25"
                              />
                              <div className="mt-1 text-right text-[11px] tabular-nums text-slate-600">{val.length}/2000</div>
                            </>
                          ) : (
                            <input id={'answer-'+q.id} aria-required={q.required} aria-invalid={Boolean(missing)}
                              value={val}
                              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                              maxLength={300}
                              placeholder={q.placeholder || t.answerPh}
                              className="mt-3 w-full rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 text-sm text-red-400">
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setError(null);
                        if (view.page > 0) setView({ ...view, page: view.page - 1 });
                        else setView({ kind: 'detail', form: view.form });
                      }}
                      className="btn-ghost"
                    >
                      {t.prev}
                    </button>
                    {view.page < view.form.pages.length - 1 ? (
                      <button
                        onClick={() => {
                          if (!validatePage(view.form, view.page)) return setError(t.requiredErr);
                          setError(null);
                          setView({ ...view, page: view.page + 1 });
                        }}
                        className="btn-primary"
                      >
                        {t.next}
                      </button>
                    ) : (
                      <button
                        disabled={pending}
                        onClick={() => {
                          if (!validatePage(view.form, view.page)) return setError(t.requiredErr);
                          setView({kind:'review',form:view.form});
                        }}
                        className="btn-primary disabled:opacity-60"
                      >
                        {lang==='cs'?'Zkontrolovat přihlášku':'Review application'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Ukazatel postupu (jako Google Forms) */}
            <div className="mt-5 flex items-center gap-4">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500"
                  initial={false}
                  animate={{ width: `${((view.page + 1) / view.form.pages.length) * 100}%` }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <span className="shrink-0 text-xs font-medium text-slate-400">{t.pageOf(view.page + 1, view.form.pages.length)}</span>
            </div>
          </motion.div>
        )}

        {view.kind==='review'&&<section className="card mx-auto mt-10 max-w-3xl space-y-6"><div><span className="text-xs text-brand-300">{lang==='cs'?'PŘED ODESLÁNÍM':'BEFORE SUBMITTING'}</span><h1 className="mt-2 text-2xl font-bold">{lang==='cs'?'Zkontroluj svou přihlášku':'Review your application'}</h1><p className="mt-2 text-sm text-slate-400">{view.form.title} · {lang==='cs'?'Po odeslání uvidí odpovědi staff tým.':'Your answers will be visible to the staff team after submission.'}</p></div>{view.form.pages.map((page,index)=><div key={page.id} className="border-t border-white/10 pt-5"><div className="flex justify-between gap-3"><h2 className="font-semibold">{page.title}</h2><button className="text-sm text-brand-300" disabled={pending} onClick={()=>setView({kind:'fill',form:view.form,page:index})}>{lang==='cs'?'Upravit':'Edit'}</button></div>{page.questions.map(q=><div key={q.id} className="mt-4"><h3 className="text-sm text-slate-400">{q.label}</h3><p className="mt-1 whitespace-pre-wrap break-words text-sm">{answers[q.id]||(lang==='cs'?'Bez odpovědi':'No answer')}</p></div>)}</div>)}{error&&<p role="alert" className="text-red-300">{error}</p>}<button className="btn-primary" disabled={pending} onClick={()=>submit(view.form)}>{pending?t.submitting:t.submit}</button></section>}
        {/* ===== Hotovo ===== */}
        {view.kind === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="mx-auto mt-16 max-w-md text-center">
            <div className="card">
              <div className="mx-auto -mt-24 h-36 w-36 animate-float drop-shadow-[0_0_25px_rgba(139,92,246,0.45)]">
                <PogCat className="h-full w-full" />
              </div>
              <h1 className="mt-3 text-2xl font-bold text-white">{t.doneTitle}</h1>
              <p className="mt-2 text-sm text-slate-400">{t.doneSub}</p>
              <button onClick={() => window.location.reload()} className="btn-primary mt-7 w-full">{t.backList.replace('← ', '')}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </section>

      <aside className="application-aside">
        <section className="application-aside-card">
          <h2><IconUsers width={17} height={17} />{t.roleTitle}</h2>
          {forms.length ? forms.map((form, index) => {
            const RoleIcon = [IconShieldCheck, IconLifeBuoy, IconUsers][index % 3];
            return <div className="application-role" key={form.id}>
              <RoleIcon width={16} height={16} />
              <div><strong>{form.title}</strong><p>{form.description.replace(/^\s*(?:## |[-*] )/gm, '').replace(/\*\*/g, '').slice(0, 180)}</p></div>
            </div>;
          }) : <p className="application-aside-copy">{t.roleNone}</p>}
        </section>
        <section className="application-aside-card">
          <h2><IconShieldCheck width={17} height={17} />{t.howTitle}</h2>
          <p className="application-aside-point"><IconShieldCheck width={16} height={16} />{t.accountCheck}</p>
          <p className="application-aside-point"><IconClock width={16} height={16} />{t.reviewCheck}</p>
          <p className="application-aside-point"><IconLock width={16} height={16} />{t.privacyCheck}</p>
        </section>
      </aside>
      </div>
    </div>
  );
}
