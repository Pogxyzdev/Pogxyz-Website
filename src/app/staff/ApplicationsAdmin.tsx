'use client';

import { ApplicationImageUpload } from './ApplicationImageUpload';
import { RecruitmentDescription } from '@/components/RecruitmentDescription';
import { ApplicationCover } from '@/components/ApplicationCover';
import { useState, useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  reviewSubmissionAction, saveAppFormAction, deleteAppFormAction, toggleAppFormAction, decideSubmissionAction, saveAppsNotifyAction,
  saveAppsBoardAction, clearDecidedSubmissionsAction,
  type AppFormInput, type AppsActState,
} from './apps-actions';
import type { AppForm, AppSubmission, AppStatus } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { toast } from '@/components/Toaster';

const T = {
  cs: {
    heading: '📋 Nábory (Applications)',
    sub: 'Vytvářej nábory, upravuj otázky a rozhoduj o přihláškách. Uchazeči je vyplňují na /application.',
    seniorOnly: '🔐 Upravovat nábory a rozhodovat smí jen vyšší staff (SENIOR_STAFF_IDS). Můžeš převzít posouzení a přidávat interní poznámky.',
    notifyTitle: '🔔 Oznámení o nových přihláškách',
    notifyHint: 'ID kanálu na support serveru, kam bot pošle zprávu o každé nové přihlášce. Prázdné = vypnuto.',
    notifyPh: 'ID kanálu (17–20 číslic)',
    boardTitle: '📌 Nástěnka náborů',
    boardHint: 'ID kanálu, kde bot udržuje přehled všech náborů (názvy + stav). Při otevření náboru sem pošle i oznámení s popisem a odkazem.',
    save: 'Uložit', saving: 'Ukládám…',
    filterAll: 'Vše', filterPending: '⏳ Čeká', filterApproved: '✅ Schválené', filterRejected: '❌ Zamítnuté',
    clearDecided: '🧹 Smazat vyřízené',
    confirmClear: 'Opravdu smazat všechny schválené a zamítnuté přihlášky tohoto náboru? Čekající zůstanou.',
    decidedBy: 'Rozhodl/a',
    formsTitle: '📚 Seznam náborů',
    singleOpenHint: 'Veřejně může být otevřený vždy jen jeden nábor. Otevřením jiného se předchozí automaticky uzavře.',
    activeOpening: 'Právě otevřený nábor',
    newForm: '+ Nový nábor',
    noForms: 'Zatím žádné nábory. Vytvoř první! 👆',
    open: 'Otevřený', closed: 'Uzavřený',
    pendingCount: (n: number) => `${n} čeká`,
    edit: '✏️ Upravit', subs: '📥 Přihlášky', del: '🗑️ Smazat',
    confirmDel: 'Opravdu smazat nábor včetně všech přihlášek?',
    // editor
    editTitle: 'Úprava náboru', createTitle: 'Nový nábor',
    fTitle: 'Název', fEmoji: 'Emoji', fDesc: 'Popis (uchazeč ho uvidí v detailu)', fOpen: 'Nábor je otevřený (viditelný na /application)',
    pages: 'Stránky formuláře', addPage: '+ Přidat stránku', delPage: 'Smazat stránku',
    pTitle: 'Nadpis stránky', pIntro: 'Úvodní text stránky (nepovinné)',
    questions: 'Otázky', addQ: '+ Přidat otázku',
    qLabel: 'Otázka', qType: 'Typ', qShort: 'Krátká odpověď', qLong: 'Dlouhá odpověď', qReq: 'Povinná', qPh: 'Nápověda (placeholder)',
    saveForm: '💾 Uložit nábor', cancel: 'Zrušit',
    // submissions
    subsTitle: (name: string) => `📥 Přihlášky — ${name}`,
    backForms: '← Zpět na nábory',
    noSubs: 'Zatím žádné přihlášky. Pogxyz hlídá schránku. 🐈‍⬛',
    approve: '✅ Schválit', reject: '❌ Zamítnout', decided: 'Rozhodnuto',
    show: 'Zobrazit odpovědi', hide: 'Skrýt odpovědi', noAnswer: '— bez odpovědi —',
    statusPending: '⏳ Čeká', statusApproved: '✅ Schváleno', statusRejected: '❌ Zamítnuto',
    justNow: 'právě teď', minAgo: (n: number) => `před ${n} min`, hAgo: (n: number) => `před ${n} h`,
    dAgo: (n: number) => (n === 1 ? 'před 1 dnem' : `před ${n} dny`),
  },
  en: {
    heading: '📋 Applications',
    sub: 'Create openings, edit questions and decide on submissions. Applicants fill them in at /application.',
    seniorOnly: '🔐 Only senior staff (SENIOR_STAFF_IDS) can edit openings and decide. You can claim reviews and add internal notes.',
    notifyTitle: '🔔 New application notifications',
    notifyHint: 'Channel ID on the support server where the bot announces every new submission. Empty = off.',
    notifyPh: 'Channel ID (17–20 digits)',
    boardTitle: '📌 Openings board',
    boardHint: 'Channel ID where the bot maintains an overview of all openings (names + status). Opening announcements with description and link go there too.',
    save: 'Save', saving: 'Saving…',
    filterAll: 'All', filterPending: '⏳ Pending', filterApproved: '✅ Approved', filterRejected: '❌ Rejected',
    clearDecided: '🧹 Clear decided',
    confirmClear: 'Really delete all approved and rejected submissions of this opening? Pending ones stay.',
    decidedBy: 'Decided by',
    formsTitle: '📚 Openings',
    singleOpenHint: 'Only one opening can be public at a time. Opening another one automatically closes the current opening.',
    activeOpening: 'Currently open',
    newForm: '+ New opening',
    noForms: 'No openings yet. Create the first one! 👆',
    open: 'Open', closed: 'Closed',
    pendingCount: (n: number) => `${n} pending`,
    edit: '✏️ Edit', subs: '📥 Submissions', del: '🗑️ Delete',
    confirmDel: 'Really delete this opening including all submissions?',
    editTitle: 'Edit opening', createTitle: 'New opening',
    fTitle: 'Title', fEmoji: 'Emoji', fDesc: 'Description (shown to applicants)', fOpen: 'Opening is live (visible at /application)',
    pages: 'Form pages', addPage: '+ Add page', delPage: 'Delete page',
    pTitle: 'Page title', pIntro: 'Page intro (optional)',
    questions: 'Questions', addQ: '+ Add question',
    qLabel: 'Question', qType: 'Type', qShort: 'Short answer', qLong: 'Long answer', qReq: 'Required', qPh: 'Placeholder hint',
    saveForm: '💾 Save opening', cancel: 'Cancel',
    subsTitle: (name: string) => `📥 Submissions — ${name}`,
    backForms: '← Back to openings',
    noSubs: 'No submissions yet. The cat is watching the mailbox. 🐈‍⬛',
    approve: '✅ Approve', reject: '❌ Reject', decided: 'Decided',
    show: 'Show answers', hide: 'Hide answers', noAnswer: '— no answer —',
    statusPending: '⏳ Pending', statusApproved: '✅ Approved', statusRejected: '❌ Rejected',
    justNow: 'just now', minAgo: (n: number) => `${n} min ago`, hAgo: (n: number) => `${n} h ago`, dAgo: (n: number) => `${n} d ago`,
  },
} as const;

const STATUS_STYLE: Record<AppStatus, string> = {
  pending: 'bg-amber-400/15 text-amber-200 ring-amber-400/30',
  approved: 'bg-emerald-400/15 text-emerald-200 ring-emerald-400/30',
  rejected: 'bg-red-400/15 text-red-200 ring-red-400/30',
};

type Draft = AppFormInput & { pages: { id?: string; title: string; intro?: string; questions: { id?: string; label: string; type: 'short' | 'long'; required: boolean; placeholder?: string }[] }[] };

const blankDraft = (lang:Locale): Draft => ({
  title: '',
  emoji: '📋',
  description: '',
  open: false,
  pages: [{ title: lang==='en'?'Page 1':'Stránka 1', intro: '', questions: [{ label: '', type: 'short', required: true, placeholder: '' }] }],
});

function relTime(ts: number, t: (typeof T)['cs'] | (typeof T)['en']) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60_000);
  if (min < 1) return t.justNow;
  if (min < 60) return t.minAgo(min);
  const h = Math.floor(min / 60);
  if (h < 24) return t.hAgo(h);
  return t.dAgo(Math.floor(h / 24));
}

export function ApplicationsAdmin({
  lang, forms, subsByForm, notifyChannelId, boardChannelId, isSenior, viewerId,
}: {
  lang: Locale;
  forms: AppForm[];
  subsByForm: Record<string, AppSubmission[]>;
  notifyChannelId: string | null;
  boardChannelId: string | null;
  isSenior: boolean;
  viewerId: string;
}) {
  const t = T[lang];
  const router = useRouter();
  const [mode, setMode] = useState<{ kind: 'list' } | { kind: 'edit'; draft: Draft } | { kind: 'subs'; formId: string }>({ kind: 'list' });
  const [msg, setMsg] = useState<AppsActState>(null);
  const [notify, setNotify] = useState(notifyChannelId ?? '');
  const [board, setBoard] = useState(boardChannelId ?? '');
  const [search,setSearch] = useState('');
  const [unassigned,setUnassigned] = useState(false);
  const [noteDrafts,setNoteDrafts] = useState<Record<string,string>>({});
  const [filter, setFilter] = useState<'all' | AppStatus>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [imageBusy,setImageBusy]=useState(false);

  const run = (fn: () => Promise<AppsActState>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn();
      setMsg(res);
      if (res) res.ok ? toast.success(res.message) : toast.error(res.message);
      if (res?.ok) {
        after?.();
        router.refresh();
      }
    });

  const Toast = () => (
    <AnimatePresence>
      {msg && (
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`mt-3 text-sm ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
          {msg.message}
        </motion.p>
      )}
    </AnimatePresence>
  );

  // ============ EDITOR ============
  if (mode.kind === 'edit') {
    const d = mode.draft;
    const set = (patch: Partial<Draft>) => setMode(current=>current.kind==='edit'?{kind:'edit',draft:{...current.draft,...patch}}:current);
    const setPage = (i: number, patch: Partial<Draft['pages'][number]>) =>
      set({ pages: d.pages.map((p, idx) => (idx === i ? { ...p, ...patch } : p)) });
    const setQ = (pi: number, qi: number, patch: Partial<Draft['pages'][number]['questions'][number]>) =>
      setPage(pi, { questions: d.pages[pi].questions.map((q, idx) => (idx === qi ? { ...q, ...patch } : q)) });

    const input = 'w-full rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25';

    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">{d.id ? t.editTitle : t.createTitle}</h2>
          <button disabled={imageBusy} onClick={() => setMode({ kind: 'list' })} className="btn-ghost !px-3 !py-1.5 text-sm">{t.cancel}</button>
        </div>

        <div className="card space-y-4 recruitment-editor">
          <ApplicationImageUpload value={d.coverImage} onChange={coverImage=>set({coverImage})} title={d.title} lang={lang} onBusy={setImageBusy}/>
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.fTitle}</label>
              <input value={d.title} onChange={(e) => set({ title: e.target.value })} maxLength={80} className={`mt-1.5 ${input}`} placeholder={lang==='en'?'Moderator':'Moderátor'} />
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.fEmoji}</label>
              <input value={d.emoji} onChange={(e) => set({ emoji: e.target.value })} maxLength={8} className={`mt-1.5 ${input} text-center`} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.fDesc}</label>
            <textarea value={d.description} onChange={(e) => set({ description: e.target.value })} rows={7} maxLength={2000} className={`mt-1.5 ${input} resize-y`} />
          </div>
          <p className="text-sm text-slate-400">{lang==='cs'?'Popiš tým, očekávání a průběh výběru. Podporujeme ## nadpis, **tučný text** a odrážky začínající pomlčkou.':'Describe the team, expectations and selection process. Use ## headings, **bold text** and dash lists.'}</p>
          {d.description&&<details className="rounded-xl border border-white/10 p-4"><summary className="cursor-pointer font-medium">{lang==='cs'?'Náhled popisu':'Description preview'}</summary><RecruitmentDescription text={d.description}/></details>}
          <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
            <input type="checkbox" checked={d.open} onChange={(e) => set({ open: e.target.checked })} className="h-4 w-4 accent-brand-500" />
            {t.fOpen}
          </label>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">{t.pages}</h3>
          <div className="mt-3 space-y-4">
            {d.pages.map((p, pi) => (
              <div key={pi} className="card !border-brand-400/20">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-brand-500/15 px-2.5 py-0.5 text-xs font-semibold text-brand-200 ring-1 ring-brand-400/20">📄 {pi + 1}/{d.pages.length}</span>
                  {d.pages.length > 1 && (
                    <button onClick={() => set({ pages: d.pages.filter((_, i) => i !== pi) })} className="text-xs text-slate-500 transition-colors hover:text-red-300">✕ {t.delPage}</button>
                  )}
                </div>
                <div className="mt-3 grid gap-3">
                  <input value={p.title} onChange={(e) => setPage(pi, { title: e.target.value })} maxLength={80} className={input} placeholder={t.pTitle} />
                  <input value={p.intro ?? ''} onChange={(e) => setPage(pi, { intro: e.target.value })} maxLength={500} className={input} placeholder={t.pIntro} />
                </div>
                <div className="mt-4 space-y-3">
                  {p.questions.map((q, qi) => (
                    <div key={qi} className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <input value={q.label} onChange={(e) => setQ(pi, qi, { label: e.target.value })} maxLength={200} className={`${input} flex-1 !py-2`} placeholder={t.qLabel} />
                        <select value={q.type} onChange={(e) => setQ(pi, qi, { type: e.target.value as 'short' | 'long' })} className="rounded-xl border border-white/10 bg-ink-800 px-3 py-2 text-sm text-slate-200 outline-none">
                          <option value="short">{t.qShort}</option>
                          <option value="long">{t.qLong}</option>
                        </select>
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-400">
                          <input type="checkbox" checked={q.required} onChange={(e) => setQ(pi, qi, { required: e.target.checked })} className="h-3.5 w-3.5 accent-brand-500" />
                          {t.qReq}
                        </label>
                        {p.questions.length > 1 && (
                          <button onClick={() => setPage(pi, { questions: p.questions.filter((_, i) => i !== qi) })} className="text-slate-500 transition-colors hover:text-red-300">✕</button>
                        )}
                      </div>
                      <input value={q.placeholder ?? ''} onChange={(e) => setQ(pi, qi, { placeholder: e.target.value })} maxLength={100} className={`${input} mt-2 !py-2 text-xs`} placeholder={t.qPh} />
                    </div>
                  ))}
                  {p.questions.length < 8 && (
                    <button onClick={() => setPage(pi, { questions: [...p.questions, { label: '', type: 'short', required: false, placeholder: '' }] })} className="btn-ghost w-full !py-2 text-sm">
                      {t.addQ}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {d.pages.length < 5 && (
              <button onClick={() => set({ pages: [...d.pages, { title: `${lang==='en'?'Page':'Stránka'} ${d.pages.length + 1}`, intro: '', questions: [{ label: '', type: 'short', required: false, placeholder: '' }] }] })} className="btn-ghost w-full">
                {t.addPage}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button disabled={pending||imageBusy} onClick={() => run(() => saveAppFormAction(d), () => setMode({ kind: 'list' }))} className="btn-primary disabled:opacity-60">
            {pending ? t.saving : t.saveForm}
          </button>
          <button disabled={pending||imageBusy} onClick={() => setMode({ kind: 'list' })} className="btn-ghost">{t.cancel}</button>
        </div>
        <Toast />
      </motion.div>
    );
  }

  // ============ PŘIHLÁŠKY ============
  if (mode.kind === 'subs') {
    const form = forms.find((f) => f.id === mode.formId);
    const allSubs = [...(subsByForm[mode.formId] ?? [])].sort((a, b) => b.createdAt - a.createdAt);
    const subs = allSubs.filter(s=>(filter==='all'||s.status===filter)&&(!unassigned||(!s.reviewerId&&s.status==='pending'))&&`${s.username} ${s.userId}`.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>a.createdAt-b.createdAt);
    const decidedCount = allSubs.filter((s) => s.status !== 'pending').length;
    const questionLabel = (qid: string) => form?.pages.flatMap((p) => p.questions).find((q) => q.id === qid)?.label ?? qid;
    const allQuestions = form?.pages.flatMap((p) => p.questions) ?? [];
    const filters: { key: 'all' | AppStatus; label: string }[] = [
      { key: 'all', label: `${t.filterAll} (${allSubs.length})` },
      { key: 'pending', label: `${t.filterPending} (${allSubs.filter((s) => s.status === 'pending').length})` },
      { key: 'approved', label: `${t.filterApproved} (${allSubs.filter((s) => s.status === 'approved').length})` },
      { key: 'rejected', label: `${t.filterRejected} (${allSubs.filter((s) => s.status === 'rejected').length})` },
    ];
    const BORDER: Record<AppStatus, string> = {
      pending: 'border-l-amber-400/60',
      approved: 'border-l-emerald-400/60',
      rejected: 'border-l-red-400/60',
    };

    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-white">{t.subsTitle(form ? `${form.emoji} ${form.title}` : '')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {decidedCount > 0 && isSenior && (
              <button
                disabled={pending}
                onClick={() => { if (window.confirm(t.confirmClear)) run(() => clearDecidedSubmissionsAction(mode.formId)); }}
                className="btn-ghost !px-3 !py-1.5 text-xs text-slate-400 hover:text-red-200 disabled:opacity-50"
              >
                {t.clearDecided} ({decidedCount})
              </button>
            )}
            <button onClick={() => setMode({ kind: 'list' })} className="btn-ghost !px-3 !py-1.5 text-sm">{t.backForms}</button>
          </div>
        </div>

        <div className="review-tools"><input className="input-base" aria-label={lang==='cs'?'Hledat uchazeče':'Search applicants'} placeholder={lang==='cs'?'Hledat jméno nebo Discord ID…':'Search name or Discord ID…'} value={search} onChange={e=>setSearch(e.target.value)}/><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unassigned} onChange={e=>setUnassigned(e.target.checked)}/>{lang==='cs'?'Jen nepřevzaté':'Unassigned only'}</label><span className="text-xs text-slate-400">{lang==='cs'?'Od nejstarší přihlášky':'Oldest applications first'}</span></div>
        {/* Filtry stavu */}
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 transition-colors ${
                filter === f.key ? 'bg-brand-500/20 text-brand-100 ring-brand-400/40' : 'bg-white/[0.03] text-slate-400 ring-white/10 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <Toast />
        {subs.length === 0 ? (
          <p className="card text-sm text-slate-400">{allSubs.length?(lang==='cs'?'Žádná přihláška neodpovídá filtru.':'No applications match these filters.'):t.noSubs}</p>
        ) : (
          <div className="space-y-3">
            {subs.map((s) => {
              const statusLabel = s.status === 'pending' ? t.statusPending : s.status === 'approved' ? t.statusApproved : t.statusRejected;
              const isOpen = expanded === s.id;
              return (
                <motion.div key={s.id} layout className={`card !border-l-4 !p-0 ${BORDER[s.status]}`}>
                  <div className="flex flex-wrap items-center gap-4 p-4">
                    {s.avatar ? (
                      <Image src={s.avatar} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full ring-2 ring-brand-400/30" unoptimized />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-500/20 text-lg ring-2 ring-brand-400/30" aria-hidden>👤</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-white">{s.username}</div>
                      <code className="font-mono text-[11px] text-slate-500">{s.userId}</code>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLE[s.status]}`}>{statusLabel}</span>
                    <span className="text-xs text-slate-500" title={new Date(s.createdAt).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}>
                      🕐 {relTime(s.createdAt, t)}
                    </span>
                    <button onClick={() => setExpanded(isOpen ? null : s.id)} className="btn-ghost !px-3 !py-1.5 text-xs">
                      {isOpen ? t.hide : t.show}
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                        <div className="space-y-3 border-t border-white/10 p-4">
                          {(s.questionSnapshot??allQuestions).map((q) => (
                            <div key={q.id}>
                              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">{q.label}</div>
                              <p className="mt-1 whitespace-pre-line rounded-lg bg-white/[0.03] px-3 py-2 text-sm text-slate-300">{s.answers[q.id] || <span className="text-slate-600">{t.noAnswer}</span>}</p>
                            </div>
                          ))}
                          <div className="review-workbench space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{lang==='cs'?'Posuzuje':'Reviewer'}: <strong>{s.reviewerName||s.reviewerId||(lang==='cs'?'Nepřevzato':'Unassigned')}</strong></p>{s.status==='pending'&&(!s.reviewerId||s.reviewerId===viewerId)&&<button className="btn-ghost" disabled={pending} onClick={()=>run(()=>reviewSubmissionAction(mode.formId,s.id,s.reviewerId?'release':'claim'))}>{s.reviewerId?(lang==='cs'?'Uvolnit přihlášku':'Release application'):(lang==='cs'?'Převzít posouzení':'Claim review')}</button>}</div>
                            <h4 className="text-sm font-semibold">{lang==='cs'?'Interní poznámky týmu':'Internal team notes'}</h4><p className="text-xs text-slate-400">{lang==='cs'?'Tyto poznámky uchazeč neuvidí.':'These notes are not visible to the applicant.'}</p>
                            {(s.notes??[]).map(note=><div className="rounded-lg border border-white/10 p-3" key={note.id}><div className="flex flex-wrap justify-between gap-2 text-xs text-slate-400"><strong>{note.authorName}</strong><time>{new Date(note.at).toLocaleString(lang==='cs'?'cs-CZ':'en-GB')}</time></div><p className="mt-2 whitespace-pre-wrap break-words text-sm">{note.body}</p></div>)}
                            <textarea className="input-base" rows={2} maxLength={1500} aria-label={lang==='cs'?'Interní poznámka':'Internal note'} value={noteDrafts[s.id]??''} onChange={e=>setNoteDrafts(d=>({...d,[s.id]:e.target.value}))}/><button className="btn-ghost" disabled={pending||!noteDrafts[s.id]?.trim()} onClick={()=>{const sent=noteDrafts[s.id];run(()=>reviewSubmissionAction(mode.formId,s.id,'note',sent),()=>setNoteDrafts(d=>({...d,[s.id]:d[s.id]===sent?'':d[s.id]})));}}>{lang==='cs'?'Přidat poznámku':'Add note'}</button>
                          </div>
                          {s.status === 'pending' && isSenior ? (
                            <div className="flex gap-3 pt-1">
                              <button disabled={pending} onClick={() => run(() => decideSubmissionAction(mode.formId, s.id, 'approved'))} className="btn border border-emerald-400/30 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-60">
                                {t.approve}
                              </button>
                              <button disabled={pending} onClick={() => run(() => decideSubmissionAction(mode.formId, s.id, 'rejected'))} className="btn border border-red-400/30 bg-red-500/15 text-red-200 hover:bg-red-500/25 disabled:opacity-60">
                                {t.reject}
                              </button>
                            </div>
                          ) : s.status !== 'pending' && s.decidedAt ? (
                            <p className="pt-1 text-xs text-slate-500">
                              ⚖️ {t.decidedBy}: {s.decidedBy ? <code className="font-mono text-slate-400">{s.decidedBy}</code> : '—'} · {relTime(s.decidedAt, t)}
                            </p>
                          ) : null}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    );
  }

  // ============ SEZNAM ============
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">{t.heading}</h2>
        <p className="mt-1 text-sm text-slate-400">{t.sub}</p>
        {!isSenior && <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">{t.seniorOnly}</p>}
      </div>

      {/* Discord kanály */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="font-semibold text-white">{t.notifyTitle}</h3>
          <p className="mt-1 text-xs text-slate-500">{t.notifyHint}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <input
              value={notify}
              onChange={(e) => setNotify(e.target.value)}
              placeholder={t.notifyPh}
              disabled={!isSenior}
              className="w-full max-w-64 rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 font-mono text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25 disabled:opacity-50"
            />
            <button disabled={!isSenior || pending} onClick={() => run(() => saveAppsNotifyAction(notify))} className="btn-primary disabled:opacity-50">
              {pending ? t.saving : t.save}
            </button>
          </div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-white">{t.boardTitle}</h3>
          <p className="mt-1 text-xs text-slate-500">{t.boardHint}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <input
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              placeholder={t.notifyPh}
              disabled={!isSenior}
              className="w-full max-w-64 rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 font-mono text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25 disabled:opacity-50"
            />
            <button disabled={!isSenior || pending} onClick={() => run(() => saveAppsBoardAction(board))} className="btn-primary disabled:opacity-50">
              {pending ? t.saving : t.save}
            </button>
          </div>
        </div>
      </section>
      <Toast />

      {/* Nábory */}
      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">{t.formsTitle}</h3>
          <button disabled={!isSenior} onClick={() => setMode({ kind: 'edit', draft: blankDraft(lang) })} className="btn-primary !px-4 !py-2 text-sm disabled:opacity-50">
            {t.newForm}
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">{t.singleOpenHint}</p>
        {forms.length === 0 ? (
          <p className="card mt-4 text-sm text-slate-400">{t.noForms}</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {forms.map((f) => {
              const subs = subsByForm[f.id] ?? [];
              const pendingCount = subs.filter((s) => s.status === 'pending').length;
              return (
                <div key={f.id} className="card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500/15 text-xl ring-1 ring-brand-400/25" aria-hidden>{f.emoji}</span>
                      <div>
                        <div className="font-semibold text-white">{f.title}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className={f.open ? 'text-emerald-300' : 'text-slate-500'}>{f.open ? `🟢 ${t.activeOpening}` : `🔴 ${t.closed}`}</span>
                          {pendingCount > 0 && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 font-semibold text-amber-200 ring-1 ring-amber-400/30">{t.pendingCount(pendingCount)}</span>}
                        </div>
                      </div>
                    </div>
                    <label className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${f.open ? 'bg-emerald-500/70' : 'bg-white/10'} ${isSenior ? 'cursor-pointer' : 'opacity-50'}`}>
                      <input type="checkbox" checked={f.open} disabled={!isSenior || pending} aria-label={`${f.open ? t.activeOpening : t.open}: ${f.title}`} onChange={(e) => run(() => toggleAppFormAction(f.id, e.target.checked))} className="peer sr-only" />
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${f.open ? 'translate-x-6' : 'translate-x-1'}`} />
                    </label>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button disabled={!isSenior} onClick={() => setMode({ kind: 'edit', draft: JSON.parse(JSON.stringify(f)) })} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-50">
                      {t.edit}
                    </button>
                    <button onClick={() => setMode({ kind: 'subs', formId: f.id })} className="btn-ghost !px-3 !py-1.5 text-xs">
                      {t.subs} ({subs.length})
                    </button>
                    <button
                      disabled={!isSenior || pending}
                      onClick={() => { if (window.confirm(t.confirmDel)) run(() => deleteAppFormAction(f.id)); }}
                      className="btn-ghost !px-3 !py-1.5 text-xs text-red-300/80 hover:text-red-200 disabled:opacity-50"
                    >
                      {t.del}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
